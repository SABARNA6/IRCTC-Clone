import { Request, Response } from 'express';
import { BookingService } from '../services/bookingService';
import { emailService } from '../services/emailService';

/**
 * Booking Controller
 * Handles all booking-related operations including email notifications
 */
export class BookingController {
  
  /**
   * Create a new booking
   */
  static async createBooking(req: Request, res: Response) {
    try {
      const body = req.body || {};

      // Ensure authenticated user id is present and used for booking
      const authUserId = (req as any).user?.userId ?? (req as any).user?.userID ?? (req as any).user?.id ?? null;
      if (!authUserId) {
        return res.status(401).json({ error: 'Authentication required to create bookings' });
      }

      // normalize into expected key(s) so BookingService picks it up
      body.user_id = body.user_id ?? body.userID ?? body.user?.id ?? authUserId;

      const booking = await BookingService.createBooking(body);
      
      res.status(201).json({
        success: true,
        message: 'Booking created successfully',
        booking,
        emailSent: true // Email is sent automatically in the service
      });
    } catch (err: any) {
      console.error('Create booking error:', err);
      const message = err?.message ?? 'Failed to create booking';
      res.status(err?.status ?? 500).json({ 
        error: 'Failed to create booking', 
        details: message 
      });
    }
  }

  /**
   * Get booking by PNR
   */
  static async getBookingByPNR(req: Request, res: Response) {
    try {
      const { pnr } = req.params;
      const booking = await BookingService.getBookingByPNR(pnr);
      
      if (!booking || booking.length === 0) {
        return res.status(404).json({ error: 'Booking not found' });
      }
      
      res.json({
        success: true,
        booking: booking[0]
      });
    } catch (error) {
      console.error('Error fetching booking by PNR:', error);
      res.status(500).json({ error: 'Failed to fetch booking' });
    }
  }

  /**
   * Get user bookings
   */
  static async getUserBookings(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const bookings = await BookingService.getUserBookings(userId);
      
      res.json({
        success: true,
        count: bookings.length,
        bookings
      });
    } catch (error) {
      console.error('Error fetching user bookings:', error);
      res.status(500).json({ error: 'Failed to fetch user bookings' });
    }
  }

  /**
   * Cancel booking
   */
  static async cancelBooking(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const result = await BookingService.cancelBooking(id);
      
      res.json({
        success: true,
        message: 'Booking cancelled successfully',
        releasedSeats: result.releasedSeats,
        pnrNumber: result.booking.pnrNumber,
        emailSent: true // Cancellation email is sent automatically
      });
    } catch (error: any) {
      console.error('Cancel booking error:', error);
      res.status(500).json({ 
        error: 'Failed to cancel booking', 
        details: error.message 
      });
    }
  }

  /**
   * Send booking details by email
   */
  static async sendBookingDetailsByEmail(req: Request, res: Response) {
    try {
      const { pnr } = req.params;
      const { email } = req.body;
      
      if (!pnr) {
        return res.status(400).json({ error: 'PNR number is required' });
      }

      const success = await BookingService.sendBookingDetailsByPNR(pnr, email);
      
      if (success) {
        res.json({
          success: true,
          message: 'Booking details sent successfully',
          pnr,
          emailSent: true
        });
      } else {
        res.status(404).json({
          error: 'Booking not found or email could not be sent',
          pnr
        });
      }
    } catch (error) {
      console.error('Error sending booking details by email:', error);
      res.status(500).json({ 
        error: 'Failed to send booking details',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * Send journey reminder email
   */
  static async sendJourneyReminder(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const success = await BookingService.sendJourneyReminderEmail(id);
      
      if (success) {
        res.json({
          success: true,
          message: 'Journey reminder sent successfully',
          bookingId: id,
          emailSent: true
        });
      } else {
        res.status(404).json({
          error: 'Booking not found or email could not be sent',
          bookingId: id
        });
      }
    } catch (error) {
      console.error('Error sending journey reminder:', error);
      res.status(500).json({ 
        error: 'Failed to send journey reminder',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * Update booking status (and send status update email)
   */
  static async updateBookingStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status, seatNumber } = req.body;
      
      if (!status) {
        return res.status(400).json({ error: 'Status is required' });
      }

      await BookingService.updateBookingStatus(id, status, seatNumber);
      
      res.json({
        success: true,
        message: 'Booking status updated successfully',
        bookingId: id,
        newStatus: status,
        emailSent: true // Status update email is sent automatically
      });
    } catch (error) {
      console.error('Error updating booking status:', error);
      res.status(500).json({ 
        error: 'Failed to update booking status',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * Get booking details for display
   */
  static async getBookingDetails(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const booking = await BookingService.getBookingById(id);
      
      if (!booking) {
        return res.status(404).json({ error: 'Booking not found' });
      }
      
      res.json({
        success: true,
        booking
      });
    } catch (error) {
      console.error('Error fetching booking details:', error);
      res.status(500).json({ error: 'Failed to fetch booking details' });
    }
  }

  /**
   * Process payment for a booking and trigger email
   */
  static async processPayment(req: Request, res: Response) {
    try {
      const { bookingId } = req.params;
      const { 
        transactionID, 
        amount, 
        paymentStatus = 'Success', 
        paymentGateway = 'Test Gateway' 
      } = req.body;
      
      if (!bookingId || !transactionID || !amount) {
        return res.status(400).json({
          error: 'Missing required fields: bookingId, transactionID, amount'
        });
      }
      
      // Import PaymentService
      const { PaymentService } = await import('../services/paymentService');
      
      // Process payment and trigger email notification
      const result = await PaymentService.processPaymentConfirmation({
        transactionID,
        bookingID: Number(bookingId),
        amount: Number(amount),
        paymentGateway,
        gatewayTransactionID: transactionID,
        paymentStatus
      });
      
      if (result.success) {
        res.json({
          success: true,
          message: result.message,
          emailSent: result.emailSent,
          bookingId
        });
      } else {
        res.status(500).json({
          success: false,
          error: result.message
        });
      }
    } catch (error) {
      console.error('Error processing payment:', error);
      res.status(500).json({
        success: false,
        error: 'Payment processing failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
  
  /**
   * Test email service for a booking
   */
  static async testBookingEmail(req: Request, res: Response) {
    try {
      const { pnr } = req.params;
      const { emailType = 'confirmation', testEmail } = req.body;
      
      if (!pnr) {
        return res.status(400).json({ error: 'PNR number is required' });
      }

      let success = false;
      let message = '';

      switch (emailType) {
        case 'confirmation':
          success = await BookingService.sendBookingDetailsByPNR(pnr, testEmail);
          message = 'Booking confirmation email test completed';
          break;
        case 'reminder':
          // Get booking ID from PNR first
          const bookingData = await BookingService.getBookingByPNR(pnr);
          if (bookingData && bookingData.length > 0) {
            success = await BookingService.sendJourneyReminderEmail(bookingData[0].booking.bookingID.toString());
            message = 'Journey reminder email test completed';
          }
          break;
        default:
          return res.status(400).json({ error: 'Invalid email type' });
      }
      
      res.json({
        success,
        message,
        pnr,
        emailType,
        testEmail: testEmail || 'default recipient',
        emailSent: success
      });
    } catch (error) {
      console.error('Error testing booking email:', error);
      res.status(500).json({ 
        error: 'Email test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * Get email service status and configuration
   */
  static async getEmailServiceStatus(req: Request, res: Response) {
    try {
      const mode = emailService.getEmailMode();
      const overrideActive = emailService.isOverrideActive();
      
      // Test connection
      const connectionTest = await emailService.testEmailConnection();
      
      res.json({
        success: true,
        emailService: {
          mode,
          overrideActive,
          connectionTest,
          features: [
            'Booking Confirmations',
            'Booking Cancellations', 
            'Status Updates',
            'Journey Reminders',
            'Waitlist Confirmations',
            'Custom Email Templates'
          ]
        }
      });
    } catch (error) {
      console.error('Error getting email service status:', error);
      res.status(500).json({ 
        error: 'Failed to get email service status',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
}