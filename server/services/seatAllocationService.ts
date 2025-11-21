import { eq, and, sql, desc, asc, isNull, not, lt, gt } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { 
  trainSeats, 
  trainCoaches, 
  trainClasses, 
  bookings, 
  passengers, 
  seatLocks,
  trains 
} from '../../shared/schema';

// Database connection
const client = postgres(process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/trainticket');
const db = drizzle(client);

export interface SeatAllocationRequest {
  trainId: number;
  classId: number;
  journeyDate: string;
  passengerCount: number;
  userId: number;
  preferences?: {
    coachPreference?: string;
    seatTypes?: string[];
    windowPreference?: boolean;
  };
}

export interface SeatLockResult {
  success: boolean;
  lockedSeats: Array<{
    seatId: number;
    seatNumber: string;
    coachDesignation: string;
    seatType: string;
    isWindowSeat: boolean;
  }>;
  lockId?: string;
  message: string;
  waitingListPosition?: number;
}

export interface SeatAllocationResult {
  success: boolean;
  bookingStatus: 'Confirmed' | 'Waitlisted' | 'RAC';
  allocatedSeats?: Array<{
    seatId: number;
    seatNumber: string;
    coachDesignation: string;
  }>;
  waitingListPosition?: number;
  message: string;
}

export class SeatAllocationService {
  
  // Lock timeout in minutes
  private static readonly LOCK_TIMEOUT_MINUTES = 10;
  
  /**
   * Main seat allocation method - handles both immediate allocation and waitlisting
   */
  static async allocateSeats(request: SeatAllocationRequest): Promise<SeatAllocationResult> {
    return await db.transaction(async (tx) => {
      try {
        console.log('🎫 Starting seat allocation for:', request);
        
        // 1. Clean up expired locks first
        await this.cleanupExpiredLocks(tx);
        
        // 2. Get available seats for the class
        const availableSeats = await this.getAvailableSeats(tx, request);
        
        console.log(`📊 Found ${availableSeats.length} available seats for class ${request.classId}`);
        
        // 3. Check if we have enough seats
        if (availableSeats.length >= request.passengerCount) {
          // Direct allocation possible
          const selectedSeats = this.selectBestSeats(availableSeats, request);
          const lockResult = await this.lockSeats(tx, selectedSeats, request.userId, request);
          
          if (lockResult.success) {
            return {
              success: true,
              bookingStatus: 'Confirmed',
              allocatedSeats: lockResult.lockedSeats.map(seat => ({
                seatId: seat.seatId,
                seatNumber: seat.seatNumber,
                coachDesignation: seat.coachDesignation
              })),
              message: `Successfully allocated ${request.passengerCount} seats`
            };
          } else {
            throw new Error(lockResult.message);
          }
        } else {
          // Not enough seats - add to waiting list
          const wlPosition = await this.addToWaitingList(tx, request);
          return {
            success: true,
            bookingStatus: 'Waitlisted',
            waitingListPosition: wlPosition,
            message: `Added to waiting list at position ${wlPosition}`
          };
        }
        
      } catch (error) {
        console.error('❌ Seat allocation failed:', error);
        throw error;
      }
    });
  }

  /**
   * Get available seats for a specific train, class, and journey date
   */
  private static async getAvailableSeats(
    tx: any, 
    request: SeatAllocationRequest
  ) {
    // Get all seats for the train and class that are not locked or booked
    const seats = await tx
      .select({
        seatId: trainSeats.seatID,
        seatNumber: trainSeats.seatNumber,
        seatType: trainSeats.seatType,
        isWindowSeat: trainSeats.isWindowSeat,
        coachId: trainSeats.coachID,
        coachDesignation: trainCoaches.coachDesignation,
        coachPosition: trainCoaches.coachPosition,
        classCode: trainClasses.classCode
      })
      .from(trainSeats)
      .innerJoin(trainCoaches, eq(trainSeats.coachID, trainCoaches.coachID))
      .innerJoin(trainClasses, eq(trainCoaches.classID, trainClasses.classID))
      .where(
        and(
          eq(trainCoaches.trainID, request.trainId),
          eq(trainCoaches.classID, request.classId),
          eq(trainSeats.isActive, true),
          eq(trainCoaches.isActive, true)
        )
      )
      .orderBy(
        trainCoaches.coachPosition, 
        trainSeats.seatNumber
      );

    // Filter out seats that are already booked for this journey date
    const bookedSeats = await tx
      .select({ seatId: passengers.seatID })
      .from(passengers)
      .innerJoin(bookings, eq(passengers.bookingID, bookings.bookingID))
      .where(
        and(
          eq(bookings.trainID, request.trainId),
          eq(bookings.journeyDate, request.journeyDate),
          not(eq(bookings.bookingStatus, 'Cancelled'))
        )
      );

    const bookedSeatIds = new Set(bookedSeats.map(s => s.seatId));

    // Filter out locked seats
    const lockedSeats = await tx
      .select({ seatId: seatLocks.seatID })
      .from(seatLocks)
      .where(
        and(
          eq(seatLocks.trainID, request.trainId),
          eq(seatLocks.journeyDate, request.journeyDate),
          gt(seatLocks.expiresAt, new Date())
        )
      );

    const lockedSeatIds = new Set(lockedSeats.map(s => s.seatId));

    // Return only available seats
    return seats.filter(seat => 
      !bookedSeatIds.has(seat.seatId) && !lockedSeatIds.has(seat.seatId)
    );
  }

  /**
   * Smart seat selection algorithm - prioritizes preferences
   */
  private static selectBestSeats(
    availableSeats: any[], 
    request: SeatAllocationRequest
  ) {
    const { passengerCount, preferences } = request;
    
    let seats = [...availableSeats];
    
    // Apply preferences if provided
    if (preferences) {
      // Coach preference
      if (preferences.coachPreference) {
        const preferredSeats = seats.filter(s => s.coachDesignation === preferences.coachPreference);
        if (preferredSeats.length >= passengerCount) {
          seats = preferredSeats;
        }
      }
      
      // Window seat preference
      if (preferences.windowPreference) {
        seats.sort((a, b) => (b.isWindowSeat ? 1 : 0) - (a.isWindowSeat ? 1 : 0));
      }
      
      // Seat type preference
      if (preferences.seatTypes && preferences.seatTypes.length > 0) {
        seats.sort((a, b) => {
          const aPreferred = preferences.seatTypes!.includes(a.seatType) ? 1 : 0;
          const bPreferred = preferences.seatTypes!.includes(b.seatType) ? 1 : 0;
          return bPreferred - aPreferred;
        });
      }
    }
    
    // Try to keep passengers in the same coach
    const coachGroups = new Map();
    seats.forEach(seat => {
      if (!coachGroups.has(seat.coachId)) {
        coachGroups.set(seat.coachId, []);
      }
      coachGroups.get(seat.coachId).push(seat);
    });
    
    // Find a coach with enough seats
    for (const [coachId, coachSeats] of coachGroups) {
      if (coachSeats.length >= passengerCount) {
        return coachSeats.slice(0, passengerCount);
      }
    }
    
    // If no single coach has enough seats, distribute across coaches
    return seats.slice(0, passengerCount);
  }

  /**
   * Lock selected seats for a user
   */
  private static async lockSeats(
    tx: any, 
    selectedSeats: any[], 
    userId: number,
    request: SeatAllocationRequest
  ): Promise<SeatLockResult> {
    try {
      const lockId = this.generateLockId();
      const expiresAt = new Date(Date.now() + this.LOCK_TIMEOUT_MINUTES * 60 * 1000);
      
      // Create lock records for each seat
      const lockRecords = selectedSeats.map(seat => ({
        lockID: lockId,
        seatID: seat.seatId,
        trainID: request.trainId,
        journeyDate: request.journeyDate,
        userID: userId,
        lockedAt: new Date(),
        expiresAt: expiresAt,
        isActive: true
      }));
      
      // Insert locks (this will fail if seats are already locked due to unique constraints)
      await tx.insert(seatLocks).values(lockRecords);
      
      console.log(`🔒 Successfully locked ${selectedSeats.length} seats with lock ID: ${lockId}`);
      
      return {
        success: true,
        lockedSeats: selectedSeats.map(seat => ({
          seatId: seat.seatId,
          seatNumber: seat.seatNumber,
          coachDesignation: seat.coachDesignation,
          seatType: seat.seatType,
          isWindowSeat: seat.isWindowSeat
        })),
        lockId,
        message: `Successfully locked ${selectedSeats.length} seats`
      };
      
    } catch (error) {
      console.error('❌ Failed to lock seats:', error);
      return {
        success: false,
        lockedSeats: [],
        message: 'Failed to lock seats - they may already be taken'
      };
    }
  }

  /**
   * Add booking to waiting list
   */
  private static async addToWaitingList(
    tx: any, 
    request: SeatAllocationRequest
  ): Promise<number> {
    // Count existing waiting list bookings for this train, class, and date
    const wlCount = await tx
      .select({ count: sql<number>`count(*)` })
      .from(bookings)
      .where(
        and(
          eq(bookings.trainID, request.trainId),
          eq(bookings.journeyDate, request.journeyDate),
          eq(bookings.classID, request.classId),
          eq(bookings.bookingStatus, 'Waitlisted')
        )
      );
    
    const position = (wlCount[0]?.count || 0) + 1;
    
    console.log(`📋 Adding to waiting list at position: ${position}`);
    
    return position;
  }

  /**
   * Process waiting list when seats become available
   */
  static async processWaitingList(
    trainId: number, 
    classId: number, 
    journeyDate: string,
    releasedSeats: number[]
  ): Promise<void> {
    await db.transaction(async (tx) => {
      try {
        console.log(`🔄 Processing waiting list for released seats: ${releasedSeats}`);
        
        // Get waiting list bookings in order
        const waitingBookings = await tx
          .select({
            bookingId: bookings.bookingID,
            userId: bookings.userID,
            totalPassengers: bookings.totalPassengers,
            bookingDate: bookings.bookingDate
          })
          .from(bookings)
          .where(
            and(
              eq(bookings.trainID, trainId),
              eq(bookings.classID, classId),
              eq(bookings.journeyDate, journeyDate),
              eq(bookings.bookingStatus, 'Waitlisted')
            )
          )
          .orderBy(asc(bookings.bookingDate)); // FIFO order
        
        for (const booking of waitingBookings) {
          // Check if we have enough released seats for this booking
          const availableCount = releasedSeats.length;
          if (availableCount >= booking.totalPassengers) {
            // Allocate seats to this waiting list booking
            const seatsToAllocate = releasedSeats.splice(0, booking.totalPassengers);
            
            // Update booking status
            await tx
              .update(bookings)
              .set({ bookingStatus: 'Confirmed' })
              .where(eq(bookings.bookingID, booking.bookingId));
            
            // Update passenger records with seat assignments
            const passengerRecords = await tx
              .select({ passengerId: passengers.passengerID })
              .from(passengers)
              .where(eq(passengers.bookingID, booking.bookingId))
              .limit(booking.totalPassengers);
            
            for (let i = 0; i < passengerRecords.length && i < seatsToAllocate.length; i++) {
              await tx
                .update(passengers)
                .set({ 
                  seatID: seatsToAllocate[i],
                  passengerStatus: 'Confirmed'
                })
                .where(eq(passengers.passengerID, passengerRecords[i].passengerId));
            }
            
            console.log(`✅ Confirmed waiting list booking ${booking.bookingId} with ${seatsToAllocate.length} seats`);
            
            // If no more seats available, break
            if (releasedSeats.length === 0) break;
          }
        }
        
      } catch (error) {
        console.error('❌ Error processing waiting list:', error);
        throw error;
      }
    });
  }

  /**
   * Release seat locks (called when booking is cancelled or payment fails)
   */
  static async releaseSeatLocks(lockId: string): Promise<boolean> {
    try {
      await db
        .update(seatLocks)
        .set({ isActive: false })
        .where(eq(seatLocks.lockID, lockId));
      
      console.log(`🔓 Released seat locks for lock ID: ${lockId}`);
      return true;
    } catch (error) {
      console.error('❌ Failed to release seat locks:', error);
      return false;
    }
  }

  /**
   * Confirm seat allocation (called after successful payment)
   */
  static async confirmSeatAllocation(
    lockId: string, 
    bookingId: number
  ): Promise<boolean> {
    return await db.transaction(async (tx) => {
      try {
        // Get locked seats
        const lockedSeats = await tx
          .select({ 
            seatId: seatLocks.seatID,
            userId: seatLocks.userID 
          })
          .from(seatLocks)
          .where(
            and(
              eq(seatLocks.lockID, lockId),
              eq(seatLocks.isActive, true)
            )
          );
        
        if (lockedSeats.length === 0) {
          throw new Error('No active locks found for this lock ID');
        }
        
        // Update passenger records with confirmed seat assignments
        const passengerRecords = await tx
          .select({ passengerId: passengers.passengerID })
          .from(passengers)
          .where(eq(passengers.bookingID, bookingId));
        
        for (let i = 0; i < Math.min(passengerRecords.length, lockedSeats.length); i++) {
          await tx
            .update(passengers)
            .set({ 
              seatID: lockedSeats[i].seatId,
              passengerStatus: 'Confirmed'
            })
            .where(eq(passengers.passengerID, passengerRecords[i].passengerId));
        }
        
        // Release the locks
        await tx
          .update(seatLocks)
          .set({ isActive: false })
          .where(eq(seatLocks.lockID, lockId));
        
        console.log(`✅ Confirmed seat allocation for booking ${bookingId}`);
        return true;
        
      } catch (error) {
        console.error('❌ Failed to confirm seat allocation:', error);
        throw error;
      }
    });
  }

  /**
   * Clean up expired seat locks
   */
  private static async cleanupExpiredLocks(tx: any): Promise<void> {
    const expiredCount = await tx
      .update(seatLocks)
      .set({ isActive: false })
      .where(
        and(
          eq(seatLocks.isActive, true),
          lt(seatLocks.expiresAt, new Date())
        )
      );
    
    if (expiredCount > 0) {
      console.log(`🧹 Cleaned up ${expiredCount} expired seat locks`);
    }
  }

  /**
   * Generate unique lock ID
   */
  private static generateLockId(): string {
    return `LOCK_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get seat availability summary for a train and class
   */
  static async getSeatAvailability(
    trainId: number, 
    classId: number, 
    journeyDate: string
  ) {
    const availableSeats = await this.getAvailableSeats(db, {
      trainId,
      classId,
      journeyDate,
      passengerCount: 1, // Not used in this context
      userId: 0 // Not used in this context
    });
    
    // Group by coach
    const coachSummary = new Map();
    availableSeats.forEach(seat => {
      const key = seat.coachDesignation;
      if (!coachSummary.has(key)) {
        coachSummary.set(key, {
          coachDesignation: seat.coachDesignation,
          totalSeats: 0,
          availableSeats: 0,
          windowSeats: 0,
          seatTypes: new Set()
        });
      }
      const summary = coachSummary.get(key);
      summary.availableSeats++;
      if (seat.isWindowSeat) summary.windowSeats++;
      summary.seatTypes.add(seat.seatType);
    });
    
    return Array.from(coachSummary.values()).map(summary => ({
      ...summary,
      seatTypes: Array.from(summary.seatTypes)
    }));
  }
}