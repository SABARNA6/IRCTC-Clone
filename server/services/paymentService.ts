import { eq, and, desc, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { payments, bookings, users, trains, stations, passengers, trainClasses } from '../../shared/schema';
import { EmailService } from './emailService';
import { BookingService } from './bookingService';

// Database connection
const client = postgres(process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/trainticket');
const db = drizzle(client);

export class PaymentService {
  
  /**
   * Process payment confirmation and trigger email notifications
   */
  static async processPaymentConfirmation(paymentData: {
    transactionID: string;
    bookingID: number;
    amount: number;
    paymentGateway?: string;
    gatewayTransactionID?: string;
    paymentStatus: 'Success' | 'Failed' | 'Pending';
  }): Promise<{ success: boolean; message: string; emailSent?: boolean }> {
    try {
      console.log(`💳 Processing payment confirmation for booking ${paymentData.bookingID}`);
      
      const { transactionID, bookingID, amount, paymentGateway, gatewayTransactionID, paymentStatus } = paymentData;
      
      // Start transaction to atomically update payment and booking status
      const result = await db.transaction(async (tx) => {
        // 1. Update or create payment record
        const existingPayment = await tx
          .select()
          .from(payments)
          .where(eq(payments.transactionID, transactionID))
          .limit(1);
        
        let paymentRecord;
        
        if (existingPayment.length > 0) {
          // Update existing payment
          const updated = await tx
            .update(payments)
            .set({
              paymentStatus,
              gatewayTransactionID,
              paymentDate: new Date(),
              failureReason: paymentStatus === 'Failed' ? 'Payment gateway declined' : null
            })
            .where(eq(payments.transactionID, transactionID))
            .returning();
          paymentRecord = updated[0];
        } else {
          // Create new payment record
          const bookingInfo = await tx
            .select({ userID: bookings.userID })
            .from(bookings)
            .where(eq(bookings.bookingID, bookingID))
            .limit(1);
          
          if (bookingInfo.length === 0) {
            throw new Error(`Booking ${bookingID} not found`);
          }
          
          const inserted = await tx
            .insert(payments)
            .values({
              bookingID,
              userID: bookingInfo[0].userID,
              transactionID,
              amount: amount.toString(),
              paymentGateway: paymentGateway || 'Unknown',
              gatewayTransactionID,
              paymentStatus,
              paymentDate: new Date(),
              processingFee: '0',
              gstAmount: '0',
              failureReason: paymentStatus === 'Failed' ? 'Payment gateway declined' : null
            })
            .returning();
          paymentRecord = inserted[0];
        }
        
        // 2. Update booking status based on payment result
        let bookingStatus;
        if (paymentStatus === 'Success') {
          bookingStatus = 'Confirmed';
        } else if (paymentStatus === 'Failed') {
          bookingStatus = 'Cancelled';
        } else {
          bookingStatus = 'Waitlisted'; // Keep as pending for 'Pending' payments
        }
        
        const updatedBooking = await tx
          .update(bookings)
          .set({ 
            bookingStatus,
            // Update payment status timestamp
            modifiedAt: new Date()
          })
          .where(eq(bookings.bookingID, bookingID))
          .returning();
        
        // 3. If payment succeeded, update passenger status to confirmed
        if (paymentStatus === 'Success') {
          await tx
            .update(passengers)
            .set({ currentStatus: 'Confirmed' })
            .where(eq(passengers.bookingID, bookingID));
        }
        
        return { 
          paymentRecord, 
          booking: updatedBooking[0],
          paymentStatus 
        };
      });
      
      // 4. Send appropriate email notification (outside transaction)
      let emailSent = false;
      try {
        if (result.paymentStatus === 'Success') {
          console.log('💳✅ Payment successful - sending confirmation email');
          await this.sendPaymentConfirmationEmail(result.booking.bookingID);
          emailSent = true;
        } else if (result.paymentStatus === 'Failed') {
          console.log('💳❌ Payment failed - sending failure notification');
          await this.sendPaymentFailureEmail(result.booking.bookingID, paymentData.gatewayTransactionID);
          emailSent = true;
        }
      } catch (emailError) {
        console.error('📧❌ Failed to send payment notification email:', emailError);
        // Don't fail the payment processing if email fails
      }
      
      return {
        success: true,
        message: `Payment ${paymentStatus.toLowerCase()} processed successfully`,
        emailSent
      };
      
    } catch (error) {
      console.error('💳❌ Payment processing failed:', error);
      return {
        success: false,
        message: `Payment processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }
  
  /**
   * Send payment confirmation email
   */
  private static async sendPaymentConfirmationEmail(bookingID: number): Promise<void> {
    try {
      // Get comprehensive booking details for email
      const bookingDetails = await db
        .select({
          // Booking info
          pnrNumber: bookings.pnrNumber,
          journeyDate: bookings.journeyDate,
          bookingDate: bookings.bookingDate,
          totalAmount: bookings.totalAmount,
          trainID: bookings.trainID,
          sourceStationID: bookings.sourceStationID,
          destinationStationID: bookings.destinationStationID,
          classID: bookings.classID,
          // User info
          userEmail: users.email,
          userName: users.username,
          // Train info
          trainName: trains.trainName,
          trainNumber: trains.trainNumber
        })
        .from(bookings)
        .leftJoin(users, eq(bookings.userID, users.userID))
        .leftJoin(trains, eq(bookings.trainID, trains.trainID))
        .where(eq(bookings.bookingID, bookingID))
        .limit(1);
      
      if (bookingDetails.length === 0) {
        throw new Error(`Booking ${bookingID} not found for email`);
      }
      
      const booking = bookingDetails[0];
      
      // Get station details
      const [sourceStation, destinationStation, classDetails, passengersList] = await Promise.all([
        db.select({
          stationName: stations.stationName,
          stationCode: stations.stationCode
        }).from(stations).where(eq(stations.stationID, booking.sourceStationID)).limit(1),
        
        db.select({
          stationName: stations.stationName,
          stationCode: stations.stationCode
        }).from(stations).where(eq(stations.stationID, booking.destinationStationID)).limit(1),
        
        db.select({
          className: trainClasses.className,
          classCode: trainClasses.classCode
        }).from(trainClasses).where(eq(trainClasses.classID, booking.classID)).limit(1),
        
        db.select({
          passengerName: passengers.passengerName,
          age: passengers.age,
          gender: passengers.gender,
          currentStatus: passengers.currentStatus,
          seatNumber: passengers.seatNumber,
          coachDesignation: passengers.coachDesignation
        }).from(passengers).where(eq(passengers.bookingID, bookingID))
      ]);
      
      // Prepare email data
      const emailData = {
        booking: {
          pnrNumber: booking.pnrNumber,
          journeyDate: booking.journeyDate,
          bookingDate: booking.bookingDate,
          totalAmount: booking.totalAmount,
          classCode: classDetails[0]?.classCode,
          className: classDetails[0]?.className
        },
        train: {
          trainName: booking.trainName,
          trainNumber: booking.trainNumber
        },
        sourceStation: sourceStation[0] || { stationName: 'Unknown', stationCode: 'N/A' },
        destinationStation: destinationStation[0] || { stationName: 'Unknown', stationCode: 'N/A' },
        passengers: passengersList.map(p => ({
          name: p.passengerName,
          age: p.age,
          gender: p.gender,
          currentStatus: p.currentStatus,
          seatNumber: p.seatNumber,
          coachDesignation: p.coachDesignation
        })),
        userEmail: booking.userEmail
      };
      
      // Send payment confirmation email with booking details
      const emailService = new EmailService();
      await emailService.sendPaymentConfirmation(emailData);
      
      console.log(`📧✅ Payment confirmation email sent to ${booking.userEmail} for PNR ${booking.pnrNumber}`);
      
    } catch (error) {
      console.error('📧❌ Error sending payment confirmation email:', error);
      throw error;
    }
  }
  
  /**
   * Send payment failure email
   */
  private static async sendPaymentFailureEmail(bookingID: number, transactionID?: string): Promise<void> {
    try {
      // Get booking and user details
      const bookingDetails = await db
        .select({
          pnrNumber: bookings.pnrNumber,
          totalAmount: bookings.totalAmount,
          trainID: bookings.trainID,
          userEmail: users.email,
          userName: users.username,
          trainName: trains.trainName,
          trainNumber: trains.trainNumber
        })
        .from(bookings)
        .leftJoin(users, eq(bookings.userID, users.userID))
        .leftJoin(trains, eq(bookings.trainID, trains.trainID))
        .where(eq(bookings.bookingID, bookingID))
        .limit(1);
      
      if (bookingDetails.length === 0 || !bookingDetails[0].userEmail) {
        console.log('⚠️ No booking or email found for payment failure notification');
        return;
      }
      
      const booking = bookingDetails[0];
      
      const emailService = new EmailService();
      await emailService.sendPaymentFailure({
        booking: {
          pnrNumber: booking.pnrNumber,
          totalAmount: booking.totalAmount
        },
        train: {
          trainName: booking.trainName,
          trainNumber: booking.trainNumber
        },
        userEmail: booking.userEmail,
        transactionID: transactionID || 'N/A',
        failureReason: 'Payment gateway declined the transaction'
      });
      
      console.log(`📧💳❌ Payment failure email sent to ${booking.userEmail} for PNR ${booking.pnrNumber}`);
      
    } catch (error) {
      console.error('📧❌ Error sending payment failure email:', error);
      throw error;
    }
  }
  
  /**
   * Process refund and send notification
   */
  static async processRefund(bookingID: number, refundAmount: number, refundReason: string): Promise<{ success: boolean; message: string }> {
    try {
      console.log(`💰 Processing refund for booking ${bookingID}, amount: ₹${refundAmount}`);
      
      // Update payment record with refund information
      const result = await db.transaction(async (tx) => {
        const paymentRecord = await tx
          .select()
          .from(payments)
          .where(eq(payments.bookingID, bookingID))
          .limit(1);
        
        if (paymentRecord.length === 0) {
          throw new Error(`Payment record not found for booking ${bookingID}`);
        }
        
        // Update payment with refund details
        const updated = await tx
          .update(payments)
          .set({
            refundAmount: refundAmount.toString(),
            refundInitiatedAt: new Date(),
            refundCompletedAt: new Date(), // In real system, this would be set by payment gateway callback
            paymentStatus: 'Refunded'
          })
          .where(eq(payments.paymentID, paymentRecord[0].paymentID))
          .returning();
        
        // Update booking status
        await tx
          .update(bookings)
          .set({ 
            bookingStatus: 'Cancelled',
            modifiedAt: new Date()
          })
          .where(eq(bookings.bookingID, bookingID));
        
        return updated[0];
      });
      
      // Send refund confirmation email
      try {
        await this.sendRefundConfirmationEmail(bookingID, refundAmount, 'Bank Transfer');
      } catch (emailError) {
        console.error('📧❌ Failed to send refund confirmation email:', emailError);
      }
      
      return {
        success: true,
        message: `Refund of ₹${refundAmount} processed successfully`
      };
      
    } catch (error) {
      console.error('💰❌ Refund processing failed:', error);
      return {
        success: false,
        message: `Refund processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }
  
  /**
   * Send refund confirmation email
   */
  private static async sendRefundConfirmationEmail(bookingID: number, refundAmount: number, refundMethod: string): Promise<void> {
    try {
      // Get booking details for email
      const bookingDetails = await BookingService.getBookingById(bookingID.toString());
      
      if (bookingDetails && bookingDetails.length > 0) {
        const emailService = new EmailService();
        
        // Use the existing refund email method from EmailService
        await emailService.sendRefundConfirmation(
          {
            booking: bookingDetails[0],
            train: { trainName: bookingDetails[0].trainName, trainNumber: bookingDetails[0].trainNumber },
            sourceStation: { stationName: bookingDetails[0].sourceStationName },
            destinationStation: { stationName: bookingDetails[0].destinationStationName },
            passengers: bookingDetails[0].passengers || [],
            userEmail: bookingDetails[0].userEmail
          },
          refundAmount,
          refundMethod
        );
        
        console.log(`📧💰 Refund confirmation email sent for booking ${bookingID}`);
      }
    } catch (error) {
      console.error('📧❌ Error sending refund confirmation email:', error);
      throw error;
    }
  }
  
  /**
   * Get payment status for a booking
   */
  static async getPaymentStatus(bookingID: number): Promise<any> {
    try {
      const paymentInfo = await db
        .select({
          paymentID: payments.paymentID,
          transactionID: payments.transactionID,
          amount: payments.amount,
          paymentStatus: payments.paymentStatus,
          paymentDate: payments.paymentDate,
          paymentGateway: payments.paymentGateway,
          refundAmount: payments.refundAmount,
          refundInitiatedAt: payments.refundInitiatedAt
        })
        .from(payments)
        .where(eq(payments.bookingID, bookingID))
        .limit(1);
      
      return paymentInfo[0] || null;
    } catch (error) {
      console.error('Error fetching payment status:', error);
      throw error;
    }
  }
}