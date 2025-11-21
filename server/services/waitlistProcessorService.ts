import { eq, and, lt, desc, asc } from 'drizzle-orm';
import { db } from '../db';
import { passengers, trainSeats, trainCoaches, bookings, trains } from '../../shared/schema';
import { EmailService } from './emailService';
import { SeatAllocationService } from './seatAllocationService';

export class WaitlistProcessorService {
  private static intervalId: NodeJS.Timeout | null = null;
  private static isProcessing = false;
  private static readonly PROCESS_INTERVAL = 1 * 60 * 1000; // 1 minute in milliseconds

  /**
   * Start the automated waitlist processing service
   */
  static start(): void {
    if (this.intervalId) {
      console.log('⚠️  Waitlist processor is already running');
      return;
    }

    console.log('🚀 Starting waitlist processor service (runs every 1 minute)');
    
    // Run immediately on startup
    this.processWaitlist().catch(error => {
      console.error('❌ Initial waitlist processing failed:', error);
    });

    // Then run every 1 minute
    this.intervalId = setInterval(async () => {
      try {
        await this.processWaitlist();
      } catch (error) {
        console.error('❌ Waitlist processing error:', error);
      }
    }, this.PROCESS_INTERVAL);

    console.log('✅ Waitlist processor service started');
  }

  /**
   * Stop the automated waitlist processing service
   */
  static stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log('🛑 Waitlist processor service stopped');
    }
  }

  /**
   * Main waitlist processing function
   */
  private static async processWaitlist(): Promise<void> {
    if (this.isProcessing) {
      console.log('⏳ Waitlist processing already in progress, skipping...');
      return;
    }

    this.isProcessing = true;
    console.log('🔄 Starting waitlist processing cycle...');

    try {
      const startTime = Date.now();
      let totalProcessed = 0;
      let totalConfirmed = 0;

      // Get all waitlisted passengers grouped by train, class, and journey date
      const waitlistedPassengers = await db
        .select({
          passengerID: passengers.passengerID,
          bookingID: passengers.bookingID,
          passengerName: passengers.passengerName,
          age: passengers.age,
          gender: passengers.gender,
          berthPreference: passengers.berthPreference,
          waitingListPosition: passengers.waitingListPosition,
          trainID: bookings.trainID,
          classID: bookings.classID,
          journeyDate: bookings.journeyDate,
          pnrNumber: bookings.pnrNumber,
          userID: bookings.userID
        })
        .from(passengers)
        .leftJoin(bookings, eq(passengers.bookingID, bookings.bookingID))
        .where(eq(passengers.currentStatus, 'Waitlisted'))
        .orderBy(
          bookings.trainID,
          bookings.classID,
          bookings.journeyDate,
          asc(passengers.waitingListPosition)
        );

      if (waitlistedPassengers.length === 0) {
        console.log('📭 No waitlisted passengers found');
        return;
      }

      console.log(`📋 Found ${waitlistedPassengers.length} waitlisted passengers`);

      // Debug: log passenger data
      console.log('🔍 Waitlisted passengers data:', waitlistedPassengers.map(p => ({
        name: p.passengerName,
        trainID: p.trainID,
        classID: p.classID,
        journeyDate: p.journeyDate
      })));

      // Group passengers by train, class, and journey date
      const groupedPassengers = this.groupPassengersByTrainClassDate(waitlistedPassengers);

      // Process each group
      for (const [groupKey, groupPassengers] of Object.entries(groupedPassengers)) {
        const [trainId, classId, journeyDate] = groupKey.split('|');
        
        console.log(`🚂 Processing group: Train ${trainId}, Class ${classId}, Date ${journeyDate} (${groupPassengers.length} passengers)`);

        const confirmed = await this.processPassengerGroup(
          Number(trainId),
          Number(classId),
          journeyDate,
          groupPassengers
        );

        totalProcessed += groupPassengers.length;
        totalConfirmed += confirmed;
      }

      const duration = Date.now() - startTime;
      console.log(`✅ Waitlist processing completed in ${duration}ms: ${totalConfirmed}/${totalProcessed} passengers confirmed`);

    } catch (error) {
      console.error('❌ Waitlist processing failed:', error);
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Group passengers by train, class, and journey date
   */
  private static groupPassengersByTrainClassDate(passengers: any[]): Record<string, any[]> {
    return passengers.reduce((groups, passenger) => {
      const key = `${passenger.trainID}|${passenger.classID}|${passenger.journeyDate}`;
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(passenger);
      return groups;
    }, {} as Record<string, any[]>);
  }

  /**
   * Process a group of passengers for the same train/class/date
   */
  private static async processPassengerGroup(
    trainId: number,
    classId: number,
    journeyDate: string,
    passengers: any[]
  ): Promise<number> {
    try {
      // Get available seats for this train/class
      const availableSeats = await this.getAvailableSeats(trainId, classId, journeyDate);
      
      if (availableSeats.length === 0) {
        console.log(`📭 No available seats for Train ${trainId}, Class ${classId}, Date ${journeyDate}`);
        return 0;
      }

      console.log(`💺 Found ${availableSeats.length} available seats for Train ${trainId}, Class ${classId}, Date ${journeyDate}`);

      let confirmedCount = 0;
      const seatsToAllocate = [...availableSeats];

      // Process passengers in waitlist order
      for (const passenger of passengers) {
        if (seatsToAllocate.length === 0) {
          console.log(`📭 No more seats available for Train ${trainId}, Class ${classId}`);
          break;
        }

        // Allocate seat based on preference
        const allocatedSeat = this.findBestSeat(seatsToAllocate, passenger.berthPreference, passenger.gender);
        
        if (allocatedSeat) {
          // Remove seat from available list
          const seatIndex = seatsToAllocate.findIndex(s => s.seatID === allocatedSeat.seatID);
          seatsToAllocate.splice(seatIndex, 1);

          // Update passenger status and seat allocation
          await this.confirmPassengerSeat(passenger, allocatedSeat);
          confirmedCount++;

          console.log(`✅ Confirmed passenger ${passenger.passengerName} (PNR: ${passenger.pnrNumber}) to seat ${allocatedSeat.seatNumber}`);

          // Send confirmation email
          await this.sendConfirmationEmail(passenger, allocatedSeat);
        }
      }

      return confirmedCount;

    } catch (error) {
      console.error(`❌ Error processing passenger group for Train ${trainId}, Class ${classId}:`, error);
      return 0;
    }
  }

  /**
   * Get available seats for a train/class/date combination
   */
  private static async getAvailableSeats(trainId: number, classId: number, journeyDate: string): Promise<any[]> {
    // Get all seats for the train/class
    const allSeats = await db
      .select({
        seatID: trainSeats.seatID,
        seatNumber: trainSeats.seatNumber,
        seatType: trainSeats.seatType,
        isWindowSeat: trainSeats.isWindowSeat,
        coachID: trainSeats.coachID,
        coachDesignation: trainCoaches.coachDesignation
      })
      .from(trainSeats)
      .leftJoin(trainCoaches, eq(trainSeats.coachID, trainCoaches.coachID))
      .where(
        and(
          eq(trainCoaches.trainID, trainId),
          eq(trainCoaches.classID, classId),
          eq(trainSeats.isActive, true)
        )
      );

    // Get occupied seats for this journey
    const occupiedSeats = await db
      .select({
        seatID: passengers.seatID
      })
      .from(passengers)
      .leftJoin(bookings, eq(passengers.bookingID, bookings.bookingID))
      .where(
        and(
          eq(bookings.trainID, trainId),
          eq(bookings.classID, classId),
          eq(bookings.journeyDate, journeyDate),
          eq(passengers.currentStatus, 'Confirmed')
        )
      );

    const occupiedSeatIds = new Set(occupiedSeats.map(s => s.seatID).filter(Boolean));

    // Return seats that are not occupied
    return allSeats.filter(seat => !occupiedSeatIds.has(seat.seatID));
  }

  /**
   * Find the best seat based on passenger preferences
   */
  private static findBestSeat(availableSeats: any[], berthPreference?: string, gender?: string): any | null {
    if (availableSeats.length === 0) return null;

    // Priority 1: Exact berth preference match
    if (berthPreference && berthPreference !== 'No_Preference') {
      const preferredSeat = availableSeats.find(seat => 
        seat.seatType === berthPreference
      );
      if (preferredSeat) return preferredSeat;
    }

    // Priority 2: Window seat for female passengers (safety preference)
    if (gender === 'Female') {
      const windowSeat = availableSeats.find(seat => seat.isWindowSeat);
      if (windowSeat) return windowSeat;
    }

    // Priority 3: Lower berths for elderly or general preference
    const lowerBerth = availableSeats.find(seat => 
      seat.seatType === 'Lower' || seat.seatType === 'LB'
    );
    if (lowerBerth) return lowerBerth;

    // Priority 4: Any available seat
    return availableSeats[0];
  }

  /**
   * Confirm passenger seat allocation in database
   */
  private static async confirmPassengerSeat(passenger: any, seat: any): Promise<void> {
    await db.transaction(async (tx) => {
      // Update passenger status and seat information
      await tx
        .update(passengers)
        .set({
          currentStatus: 'Confirmed',
          seatID: seat.seatID,
          seatNumber: seat.seatNumber,
          coachDesignation: seat.coachDesignation,
          waitingListPosition: null // Clear waitlist position
        })
        .where(eq(passengers.passengerID, passenger.passengerID));

      // Update booking status if all passengers are now confirmed
      const remainingWaitlisted = await tx
        .select({ count: passengers.passengerID })
        .from(passengers)
        .where(
          and(
            eq(passengers.bookingID, passenger.bookingID),
            eq(passengers.currentStatus, 'Waitlisted')
          )
        );

      if (remainingWaitlisted.length === 0) {
        // All passengers confirmed, update booking status
        await tx
          .update(bookings)
          .set({ bookingStatus: 'Confirmed' })
          .where(eq(bookings.bookingID, passenger.bookingID));
      }
    });
  }

  /**
   * Send confirmation email to passenger
   */
  private static async sendConfirmationEmail(passenger: any, seat: any): Promise<void> {
    try {
      const emailService = new EmailService();
      
      // Get user email from booking
      const booking = await db
        .select({
          userID: bookings.userID,
          pnrNumber: bookings.pnrNumber,
          journeyDate: bookings.journeyDate
        })
        .from(bookings)
        .where(eq(bookings.bookingID, passenger.bookingID))
        .limit(1);

      if (booking.length > 0) {
        // Get user details (you might need to join with users table to get email)
        // For now, using a simple notification format
        const emailData = {
          booking: booking[0],
          passenger: passenger,
          seat: seat,
          subject: `Seat Confirmed - PNR ${passenger.pnrNumber}`,
          message: `Good news! Your waitlisted seat has been confirmed.\n\nPassenger: ${passenger.passengerName}\nSeat: ${seat.seatNumber} (${seat.coachDesignation})\nPNR: ${passenger.pnrNumber}`
        };

        await emailService.sendWaitlistConfirmation(emailData);
      }
    } catch (error) {
      console.error('❌ Failed to send confirmation email:', error);
    }
  }

  /**
   * Get processing status
   */
  static getStatus() {
    return {
      isRunning: this.intervalId !== null,
      isProcessing: this.isProcessing,
      interval: this.PROCESS_INTERVAL
    };
  }
}