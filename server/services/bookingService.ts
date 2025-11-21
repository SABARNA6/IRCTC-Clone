import { eq, and, desc, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { bookings, users, trains, trainClasses, passengers, stations, trainSeats, trainCoaches } from '../../shared/schema';
import { QuotaService } from './quotaService';
import { emailService } from './emailService';
import { SeatConversionService } from './seatConversionService';
import { SeatAllocationService } from './seatAllocationService';

// Database connection
const client = postgres(process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/trainticket');
const db = drizzle(client);

// Create alias for destination stations
const destinationStations = stations;

export class BookingService {
  // helper: map various incoming tokens to DB enum exact values
  private static DB_BOOKING_STATUS_MAP: Record<string, string> = {
    pending: 'Waitlisted',
    waitlisted: 'Waitlisted',
    wait_listed: 'Waitlisted',
    confirmed: 'Confirmed',
    confirm: 'Confirmed',
    rac: 'RAC',
    'r a c': 'RAC',
    cancelled: 'Cancelled',
    canceled: 'Cancelled',
    chart_prepared: 'Chart_Prepared',
    chartprepared: 'Chart_Prepared'
  };

  private static normalizeBookingStatusRaw(value?: string | null): 'Confirmed' | 'RAC' | 'Waitlisted' | 'Cancelled' | 'Chart_Prepared' {
    const allowed = ['Confirmed','RAC','Waitlisted','Cancelled','Chart_Prepared'];
    if (!value) return 'Waitlisted';
    const key = String(value).trim().toLowerCase().replace(/\s+/g, '_');
    const mapped = (BookingService.DB_BOOKING_STATUS_MAP as any)[key] ?? (allowed.includes(value as any) ? value : null);
    return (mapped as any) ?? 'Waitlisted';
  }

  private static normalizePassengerStatusRaw(value?: string | null): 'Confirmed' | 'RAC' | 'Waitlisted' | 'Cancelled' | 'Chart_Prepared' {
    return BookingService.normalizeBookingStatusRaw(value);
  }

  // Create a new booking with passengers
  static async createBooking(bookingData: any) {
    try {
      console.log('Raw booking data received:', bookingData);
      
      // Convert snake_case from client to camelCase for Drizzle schema
      const normalizedData = {
        userID: bookingData.user_id ?? bookingData.userID ?? bookingData.userId,
        trainID: bookingData.train_id ?? bookingData.trainID ?? bookingData.trainId,
        classID: bookingData.class_id ?? bookingData.classID ?? bookingData.classId,
        sourceStationID: bookingData.source_station_id ?? bookingData.sourceStationID ?? bookingData.sourceStationId,
        destinationStationID: bookingData.destination_station_id ?? bookingData.destinationStationID ?? bookingData.destinationStationId,
        journeyDate: bookingData.journey_date ?? bookingData.journeyDate,
        totalPassengers: bookingData.total_passengers ?? bookingData.totalPassengers,
        totalAmount: bookingData.total_amount ?? bookingData.totalAmount,
        bookingStatus: bookingData.booking_status ?? bookingData.bookingStatus ?? null,
        bookingChannel: bookingData.booking_channel ?? 'Website',
        passengerDetails: bookingData.passengers ?? bookingData.passengerDetails ?? [],
        contactDetails: {
          mobile: bookingData.contact_mobile ?? bookingData.contactMobile,
          email: bookingData.contact_email ?? bookingData.contactEmail
        }
      };

      console.log('Normalized data:', normalizedData);

      console.log('Creating booking with data:', {
        userID: normalizedData.userID,
        userIDType: typeof normalizedData.userID,
        sourceStationID: normalizedData.sourceStationID,
        destinationStationID: normalizedData.destinationStationID,
        trainID: normalizedData.trainID,
        classID: normalizedData.classID
      });

      // Use provided PNR or generate one if not provided
      let pnrNumber = bookingData.pnr_number ?? bookingData.pnrNumber;
      if (!pnrNumber) {
        pnrNumber = this.generatePNR();
      }

      const passengerDetails = normalizedData.passengerDetails;
      const contactDetails = normalizedData.contactDetails;

      // Validate quota rules before creating booking
      const quotaValidation = QuotaService.validateBookingQuota(normalizedData, passengerDetails);
      if (!quotaValidation.valid) {
        console.error('Quota validation failed:', quotaValidation.errors);
        const err: any = new Error('Quota validation failed: ' + quotaValidation.errors.join('; '));
        err.status = 400;
        throw err;
      }

      // Wrap booking + passengers in a transaction
      const createdBooking = await db.transaction(async (tx) => {
        // Prepare booking record for Drizzle insert (using camelCase field names)
        const bookingRecord = {
          pnrNumber,
          userID: normalizedData.userID,
          trainID: normalizedData.trainID,
          classID: normalizedData.classID,
          sourceStationID: normalizedData.sourceStationID,
          destinationStationID: normalizedData.destinationStationID,
          journeyDate: normalizedData.journeyDate, // Keep as string for postgres-js compatibility
          bookingStatus: BookingService.normalizeBookingStatusRaw(normalizedData.bookingStatus),
          bookingChannel: normalizedData.bookingChannel,
          totalPassengers: normalizedData.totalPassengers,
          totalAmount: normalizedData.totalAmount ?? 0
        };

        console.log('Final booking record to insert:', bookingRecord);

        // Insert booking
        const bookingInsert = await tx.insert(bookings).values(bookingRecord).returning();
        const created = bookingInsert[0];

        console.log('Created booking:', created);

        // Fetch available seats for this train & class
        const availableSeats = await tx
          .select({
            seatID: trainSeats.seatID,
            seatNumber: trainSeats.seatNumber,
            seatType: trainSeats.seatType,
            coachID: trainSeats.coachID,
            coachDesignation: trainCoaches.coachDesignation,
          })
          .from(trainSeats)
          .leftJoin(trainCoaches, eq(trainSeats.coachID, trainCoaches.coachID))
          .where(
            and(
              eq(trainCoaches.trainID, normalizedData.trainID),
              eq(trainSeats.isActive, true)
            )
          );

        // Create individual passenger records and assign seats from availableSeats
        let createdPassengers: any[] = [];
        if (passengerDetails.length > 0) {
          const passengerRecords = passengerDetails.map((passenger: any, index: number) => {
            // assign seat if available
            const seat = availableSeats[index];
            return {
              bookingID: created.bookingID,
              passengerName: passenger.passenger_name ?? passenger.passengerName ?? passenger.name,
              age: parseInt(passenger.age, 10) || 0,
              gender: passenger.gender ?? null,
              berthPreference: passenger.berth_preference ?? passenger.berthPreference ?? 'No_Preference',
              passengerIDType: passenger.passenger_id_type ?? passenger.passengerIDType ?? null,
              passengerIDNumber: passenger.passenger_id_number ?? passenger.passengerIDNumber ?? null,
              isSeniorCitizen: passenger.is_senior_citizen ?? passenger.isSeniorCitizen ?? (parseInt(passenger.age, 10) >= 60),
              mealPreference: passenger.meal_preference ?? passenger.mealPreference ?? 'None',
              currentStatus: BookingService.normalizePassengerStatusRaw(passenger.current_status ?? passenger.currentStatus ?? 'Confirmed'),
              seatID: seat?.seatID ?? null,
              seatNumber: seat?.seatNumber ?? null,
              coachDesignation: seat?.coachDesignation ?? null
            };
          });

          console.log('Creating passenger records:', passengerRecords);
          console.log('Booking ID for passengers:', created.bookingID);
          const insertedPassengers = await tx.insert(passengers).values(passengerRecords).returning();
          createdPassengers = insertedPassengers;
          console.log('Successfully created passengers:', createdPassengers.length);
        }

        // Return combined booking + passengers for post-transaction work
        return { booking: created, passengers: createdPassengers, contactDetails };
      });

      // Send booking confirmation email (outside transaction)
      await this.sendBookingConfirmationEmail(createdBooking.booking, createdBooking.passengers, JSON.stringify(createdBooking.contactDetails));

      return createdBooking.booking;
    } catch (error) {
      console.error('Error creating booking:', error);
      throw error;
    }
  }

  // Get booking by PNR
  static async getBookingByPNR(pnr: string) {
    const result = await db
      .select({
        booking: bookings,
        train: {
          trainID: trains.trainID,
          trainName: trains.trainName,
          trainNumber: trains.trainNumber,
        },
        class: {
          classCode: trainClasses.classCode,
          className: trainClasses.className,
        }
      })
      .from(bookings)
      .leftJoin(trains, eq(bookings.trainID, trains.trainID))
      .leftJoin(trainClasses, eq(bookings.classID, trainClasses.classID))
      .where(eq(bookings.pnrNumber, pnr))
      .limit(1);

    if (result.length === 0) {
      return result;
    }

    const bookingData = result[0];

    // Get source and destination station details
    const [sourceStation, destinationStation] = await Promise.all([
      db.select({
        stationID: stations.stationID,
        stationCode: stations.stationCode,
        stationName: stations.stationName,
      }).from(stations).where(eq(stations.stationID, bookingData.booking.sourceStationID)).limit(1),
      
      db.select({
        stationID: stations.stationID,
        stationCode: stations.stationCode,
        stationName: stations.stationName,
      }).from(stations).where(eq(stations.stationID, bookingData.booking.destinationStationID)).limit(1)
    ]);

    // Get passengers for this booking with detailed seat information
    const passengerData = await db
      .select({
        passengerID: passengers.passengerID,
        name: passengers.passengerName,
        age: passengers.age,
        gender: passengers.gender,
        berthPreference: passengers.berthPreference,
        currentStatus: passengers.currentStatus,
        seatNumber: passengers.seatNumber,
        coachDesignation: passengers.coachDesignation,
        seatID: passengers.seatID,
        waitingListPosition: passengers.waitingListPosition,
        racPosition: passengers.racPosition,
        // Seat details from trainSeats table
        seatType: trainSeats.seatType,
        isWindowSeat: trainSeats.isWindowSeat,
        // Coach details
        coachID: trainCoaches.coachID,
        coachPosition: trainCoaches.coachPosition,
        seatCapacity: trainCoaches.seatCapacity
      })
      .from(passengers)
      .leftJoin(trainSeats, eq(passengers.seatID, trainSeats.seatID))
      .leftJoin(trainCoaches, eq(trainSeats.coachID, trainCoaches.coachID))
      .where(eq(passengers.bookingID, bookingData.booking.bookingID))
      .orderBy(passengers.passengerID);

    // Enhance passenger data with seat allocation details
    const enhancedPassengers = passengerData.map(passenger => ({
      ...passenger,
      seatDetails: passenger.seatID ? {
        seatID: passenger.seatID,
        seatNumber: passenger.seatNumber,
        seatType: passenger.seatType,
        isWindowSeat: passenger.isWindowSeat,
        coachDesignation: passenger.coachDesignation,
        coachPosition: passenger.coachPosition,
        isAllocated: true
      } : null,
      statusInfo: {
        status: passenger.currentStatus,
        waitingListPosition: passenger.waitingListPosition,
        racPosition: passenger.racPosition,
        isConfirmed: passenger.currentStatus === 'Confirmed' || passenger.currentStatus === 'RAC'
      }
    }));

    // Generate booking summary
    const allocatedSeats = enhancedPassengers.filter(p => p.seatDetails?.isAllocated);
    const waitlistedPassengers = enhancedPassengers.filter(p => p.currentStatus === 'Waitlisted');
    const racPassengers = enhancedPassengers.filter(p => p.currentStatus === 'RAC');

    // Add all information to the result
    return [{
      ...bookingData,
      sourceStation: sourceStation[0] || null,
      destinationStation: destinationStation[0] || null,
      from: sourceStation[0]?.stationName || 'Unknown',
      to: destinationStation[0]?.stationName || 'Unknown',
      passengers: enhancedPassengers,
      seatAllocation: {
        totalPassengers: enhancedPassengers.length,
        confirmedSeats: allocatedSeats.length,
        waitlistedCount: waitlistedPassengers.length,
        racCount: racPassengers.length,
        allocatedSeats: allocatedSeats.map(p => ({
          passengerName: p.name,
          seatNumber: p.seatDetails?.seatNumber,
          coachDesignation: p.seatDetails?.coachDesignation,
          seatType: p.seatDetails?.seatType,
          isWindowSeat: p.seatDetails?.isWindowSeat
        })),
        coaches: [...new Set(allocatedSeats.map(p => p.seatDetails?.coachDesignation).filter(Boolean))]
      }
    }];
  }

  // Get user bookings with complete details
  static async getUserBookings(userId: string) {
    console.log(`Fetching bookings for user ID: ${userId} (type: ${typeof userId})`);
    const numericUserId = parseInt(userId);
    console.log(`Parsed numeric user ID: ${numericUserId}`);
    
    // Create aliases for stations table to join both source and destination
    const sourceStations = alias(stations, 'sourceStations');
    const destStations = alias(stations, 'destStations');

    const result = await db
      .select({
        // Booking details
        bookingID: bookings.bookingID,
        pnrNumber: bookings.pnrNumber,
        journeyDate: bookings.journeyDate,
        bookingDate: bookings.bookingDate,
        bookingStatus: bookings.bookingStatus,
        totalPassengers: bookings.totalPassengers,
        totalAmount: bookings.totalAmount,
        isTatkalBooking: bookings.isTatkalBooking,
        
        // Train details
        trainID: trains.trainID,
        trainName: trains.trainName,
        trainNumber: trains.trainNumber,
        
        // Class details
        classCode: trainClasses.classCode,
        className: trainClasses.className,
        
        // Source station details
        sourceStationID: sourceStations.stationID,
        sourceStationCode: sourceStations.stationCode,
        sourceStationName: sourceStations.stationName,
        
        // Destination station details
        destStationID: destStations.stationID,
        destStationCode: destStations.stationCode,
        destStationName: destStations.stationName,
        
        // Passenger details
        passengerID: passengers.passengerID,
        passengerName: passengers.passengerName,
        passengerAge: passengers.age,
        passengerGender: passengers.gender,
        berthPreference: passengers.berthPreference,
        mealPreference: passengers.mealPreference,
        idType: passengers.passengerIDType,
        idNumber: passengers.passengerIDNumber,
        currentStatus: passengers.currentStatus,
        isSeniorCitizen: passengers.isSeniorCitizen,
      })
      .from(bookings)
      .leftJoin(trains, eq(bookings.trainID, trains.trainID))
      .leftJoin(trainClasses, eq(bookings.classID, trainClasses.classID))
      .leftJoin(sourceStations, eq(bookings.sourceStationID, sourceStations.stationID))
      .leftJoin(destStations, eq(bookings.destinationStationID, destStations.stationID))
      .leftJoin(passengers, eq(bookings.bookingID, passengers.bookingID))
      .where(eq(bookings.userID, numericUserId))
      .orderBy(desc(bookings.bookingDate)); // Sort by newest first

    console.log(`Found ${result.length} booking records`);
    console.log('Sample booking data:', result.slice(0, 2)); // Log first 2 records to see structure
    
    // Also check for any records that might have null booking IDs
    const nullBookingCount = result.filter(r => !r.bookingID).length;
    if (nullBookingCount > 0) {
      console.log(`Warning: Found ${nullBookingCount} records with null booking IDs`);
    }

    // Group results by booking ID
    const bookingMap = new Map();
    
    for (const row of result) {
      const bookingId = row.bookingID;
      
      if (!bookingId) {
        console.log('Skipping row with null booking ID:', row);
        continue;
      }
      
      if (!bookingMap.has(bookingId)) {
        console.log(`Processing booking ${bookingId} - PNR: ${row.pnrNumber}`);

        bookingMap.set(bookingId, {
          booking: {
            bookingID: row.bookingID,
            pnrNumber: row.pnrNumber,
            journeyDate: row.journeyDate,
            bookingDate: row.bookingDate,
            bookingStatus: row.bookingStatus,
            totalPassengers: row.totalPassengers,
            totalAmount: row.totalAmount,
            isTatkalBooking: row.isTatkalBooking,
          },
          train: {
            trainID: row.trainID,
            trainName: row.trainName,
            trainNumber: row.trainNumber,
          },
          class: {
            classCode: row.classCode,
            className: row.className,
          },
          sourceStation: {
            stationID: row.sourceStationID,
            stationCode: row.sourceStationCode,
            stationName: row.sourceStationName,
          },
          destinationStation: {
            stationID: row.destStationID,
            stationCode: row.destStationCode,
            stationName: row.destStationName,
          },
          passengers: [],
        });
      }

      // Add passenger to the booking if exists
      if (row.passengerID) {
        bookingMap.get(bookingId).passengers.push({
          passengerID: row.passengerID,
          name: row.passengerName,
          age: row.passengerAge,
          gender: row.passengerGender,
          berthPreference: row.berthPreference,
          mealPreference: row.mealPreference,
          idType: row.idType,
          idNumber: row.idNumber,
          currentStatus: row.currentStatus,
          isSeniorCitizen: row.isSeniorCitizen,
        });
      }
    }

    const bookingsArray = Array.from(bookingMap.values());
    console.log(`Returning ${bookingsArray.length} grouped bookings`);
    return bookingsArray;
  }

  // Get booking by ID
  static async getBookingById(bookingId: string) {
    const numericBookingId = parseInt(bookingId);
    
    // Create aliases for stations table to join both source and destination
    const sourceStations = alias(stations, 'sourceStations');
    const destStations = alias(stations, 'destStations');

    const result = await db
      .select({
        // Booking details
        bookingID: bookings.bookingID,
        pnrNumber: bookings.pnrNumber,
        journeyDate: bookings.journeyDate,
        bookingDate: bookings.bookingDate,
        bookingStatus: bookings.bookingStatus,
        totalPassengers: bookings.totalPassengers,
        totalAmount: bookings.totalAmount,
        isTatkalBooking: bookings.isTatkalBooking,
        
        // Train details
        trainID: trains.trainID,
        trainName: trains.trainName,
        trainNumber: trains.trainNumber,
        
        // Class details
        classCode: trainClasses.classCode,
        className: trainClasses.className,
        
        // Source station details
        sourceStationID: sourceStations.stationID,
        sourceStationCode: sourceStations.stationCode,
        sourceStationName: sourceStations.stationName,
        
        // Destination station details
        destStationID: destStations.stationID,
        destStationCode: destStations.stationCode,
        destStationName: destStations.stationName,
        
        // Passenger details
        passengerID: passengers.passengerID,
        passengerName: passengers.passengerName,
        passengerAge: passengers.age,
        passengerGender: passengers.gender,
        berthPreference: passengers.berthPreference,
        mealPreference: passengers.mealPreference,
        currentStatus: passengers.currentStatus,
      })
      .from(bookings)
      .leftJoin(trains, eq(bookings.trainID, trains.trainID))
      .leftJoin(trainClasses, eq(bookings.classID, trainClasses.classID))
      .leftJoin(sourceStations, eq(bookings.sourceStationID, sourceStations.stationID))
      .leftJoin(destStations, eq(bookings.destinationStationID, destStations.stationID))
      .leftJoin(passengers, eq(bookings.bookingID, passengers.bookingID))
      .where(eq(bookings.bookingID, numericBookingId));

    if (result.length === 0) {
      return null;
    }

    // Group passenger data
    const bookingData = result[0];
    const passengersList = result
      .filter(row => row.passengerID)
      .map(row => ({
        name: row.passengerName,
        age: row.passengerAge,
        gender: row.passengerGender,
        berthPreference: row.berthPreference,
        mealPreference: row.mealPreference,
        currentStatus: row.currentStatus,
      }));

    return {
      booking: {
        bookingID: bookingData.bookingID,
        pnrNumber: bookingData.pnrNumber,
        journeyDate: bookingData.journeyDate,
        bookingDate: bookingData.bookingDate,
        bookingStatus: bookingData.bookingStatus,
        totalPassengers: bookingData.totalPassengers,
        totalAmount: bookingData.totalAmount,
        isTatkalBooking: bookingData.isTatkalBooking,
      },
      train: {
        trainID: bookingData.trainID,
        trainName: bookingData.trainName,
        trainNumber: bookingData.trainNumber,
      },
      class: {
        classCode: bookingData.classCode,
        className: bookingData.className,
      },
      sourceStation: {
        stationID: bookingData.sourceStationID,
        stationCode: bookingData.sourceStationCode,
        stationName: bookingData.sourceStationName,
      },
      destinationStation: {
        stationID: bookingData.destStationID,
        stationCode: bookingData.destStationCode,
        stationName: bookingData.destStationName,
      },
      passengers: passengersList,
    };
  }

  // Generate ticket PDF (simplified version)
  static async generateTicketPDF(booking: any) {
    // For now, return a simple text-based ticket
    // In production, you'd use a PDF library like puppeteer or jsPDF
    const ticketContent = `
RAILWAY TICKET
==========================================
PNR: ${booking.booking.pnrNumber}
Status: ${booking.booking.bookingStatus}
==========================================

TRAIN DETAILS:
Train: ${booking.train.trainName} (${booking.train.trainNumber})
Class: ${booking.class.className} (${booking.class.classCode})

JOURNEY:
From: ${booking.sourceStation.stationName} (${booking.sourceStation.stationCode})
To: ${booking.destinationStation.stationName} (${booking.destinationStation.stationCode})
Date: ${new Date(booking.booking.journeyDate).toLocaleDateString('en-IN')}

PASSENGERS:
${booking.passengers.map((p: any, i: number) => 
  `${i + 1}. ${p.name} (${p.age}/${p.gender}) - ${p.currentStatus}`
).join('\n')}

BOOKING DETAILS:
Total Passengers: ${booking.booking.totalPassengers}
Total Amount: ₹${booking.booking.totalAmount}
Booked On: ${new Date(booking.booking.bookingDate).toLocaleDateString('en-IN')}
Tatkal: ${booking.booking.isTatkalBooking ? 'Yes' : 'No'}

==========================================
This is a computer generated ticket.
Please carry a valid ID proof during travel.
==========================================
    `;

    return Buffer.from(ticketContent, 'utf-8');
  }
  static async cancelBooking(bookingId: string) {
    return await db.transaction(async (tx) => {
      console.log(`🚫 Starting cancellation process for booking ID: ${bookingId}`);

      // Get the booking details first
      const bookingDetails = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.bookingID, parseInt(bookingId)))
        .limit(1);

      if (!bookingDetails.length) {
        throw new Error('Booking not found');
      }

      const booking = bookingDetails[0];
      console.log(`📋 Found booking: PNR ${booking.pnrNumber}, Status: ${booking.bookingStatus}`);

      if (booking.bookingStatus === 'Cancelled') {
        throw new Error('Booking is already cancelled');
      }

      // Get passengers for this booking who have allocated seats
      const passengersWithSeats = await tx
        .select({
          passengerID: passengers.passengerID,
          passengerName: passengers.passengerName,
          seatID: passengers.seatID,
          seatNumber: passengers.seatNumber,
          coachDesignation: passengers.coachDesignation,
          currentStatus: passengers.currentStatus
        })
        .from(passengers)
        .where(and(
          eq(passengers.bookingID, parseInt(bookingId)),
          sql`seat_id IS NOT NULL`
        ));

      console.log(`🪑 Found ${passengersWithSeats.length} passengers with allocated seats`);

      // Release allocated seats by clearing passenger seat assignments
      if (passengersWithSeats.length > 0) {
        for (const passenger of passengersWithSeats) {
          await tx
            .update(passengers)
            .set({
              currentStatus: 'Cancelled',
              seatID: null,
              seatNumber: null,
              coachDesignation: null
            })
            .where(eq(passengers.passengerID, passenger.passengerID));
          
          console.log(`🔄 Released seat ${passenger.seatNumber} (${passenger.coachDesignation}) from passenger ${passenger.passengerName}`);
        }

        // Update seat availability counts
        await tx.execute(sql`
          UPDATE seat_availability 
          SET available_seats = available_seats + ${passengersWithSeats.length}
          WHERE train_id = ${booking.trainID} 
            AND class_id = ${booking.classID} 
            AND journey_date = ${booking.journeyDate}
            AND source_station_id = ${booking.sourceStationID} 
            AND destination_station_id = ${booking.destinationStationID}
        `);

        console.log(`📈 Released ${passengersWithSeats.length} seats back to availability pool`);
      }

      // Update booking status to cancelled
      await tx
        .update(bookings)
        .set({ 
          bookingStatus: 'Cancelled',
          cancellationDate: new Date()
        })
        .where(eq(bookings.bookingID, parseInt(bookingId)));

      console.log(`✅ Booking ${booking.pnrNumber} marked as cancelled`);

      return {
        success: true,
        releasedSeats: passengersWithSeats.length,
        booking: booking
      };
    }).then(async (result) => {
      // Send cancellation email (outside transaction)
      await this.sendBookingCancellationEmail(bookingId);

      // Import and trigger waitlist processing if seats were released
      if (result.releasedSeats > 0) {
        console.log(`🔄 Triggering waitlist processing due to ${result.releasedSeats} released seats`);
        try {
          const { WaitlistProcessorService } = await import('./waitlistProcessorService');
          // Run waitlist processing in background (non-blocking)
          setImmediate(async () => {
            try {
              await WaitlistProcessorService.processWaitlist();
              console.log(`✅ Waitlist processing completed after cancellation`);
            } catch (error) {
              console.error('❌ Error in waitlist processing after cancellation:', error);
            }
          });
        } catch (error) {
          console.error('❌ Failed to trigger waitlist processing:', error);
        }
      }

      return result;
    });
  }

  // Update booking status
  static async updateBookingStatus(bookingId: string, status: string, seatNumber?: string) {
    const updateData: any = { bookingStatus: status };

    await db
      .update(bookings)
      .set(updateData)
      .where(eq(bookings.bookingID, parseInt(bookingId)));
    
    // Send status update email
    await this.sendStatusUpdateEmail(bookingId, status);
  }

  // Send booking confirmation email
  private static async sendBookingConfirmationEmail(booking: any, passengers: any[], contactDetails?: string) {
    try {
      if (!contactDetails) {
        console.log('No contact details provided, skipping email');
        return;
      }

      const contact = JSON.parse(contactDetails);
      const userEmail = contact.email;

      if (!userEmail) {
        console.log('No email provided in contact details, skipping email');
        return;
      }

      // Get train details
      const trainDetails = await db
        .select({
          trainID: trains.trainID,
          trainName: trains.trainName,
          trainNumber: trains.trainNumber,
        })
        .from(trains)
        .where(eq(trains.trainID, booking.trainID))
        .limit(1);

      // Get source and destination station details
      const [sourceStation, destinationStation] = await Promise.all([
        db.select({
          stationID: stations.stationID,
          stationCode: stations.stationCode,
          stationName: stations.stationName,
        }).from(stations).where(eq(stations.stationID, booking.sourceStationID)).limit(1),
        
        db.select({
          stationID: stations.stationID,
          stationCode: stations.stationCode,
          stationName: stations.stationName,
        }).from(stations).where(eq(stations.stationID, booking.destinationStationID)).limit(1)
      ]);

      const emailData = {
        booking,
        train: trainDetails[0],
        sourceStation: sourceStation[0],
        destinationStation: destinationStation[0],
        passengers: passengers.map(p => ({
          name: p.passengerName,
          age: p.age,
          gender: p.gender
        })),
        userEmail
      };

      await emailService.sendBookingConfirmation(emailData);
    } catch (error) {
      console.error('Error sending booking confirmation email:', error);
      // Don't throw error as email is not critical for booking creation
    }
  }

  // Send booking cancellation email
  private static async sendBookingCancellationEmail(bookingId: string) {
    try {
      // Get complete booking details for email
      const bookingDetails = await this.getBookingDetailsForEmail(bookingId);
      
      if (bookingDetails && bookingDetails.userEmail) {
        await emailService.sendBookingCancellation(bookingDetails);
      }
    } catch (error) {
      console.error('Error sending booking cancellation email:', error);
    }
  }

  // Send booking status update email
  private static async sendStatusUpdateEmail(bookingId: string, newStatus: string) {
    try {
      // Get complete booking details for email
      const bookingDetails = await this.getBookingDetailsForEmail(bookingId);
      
      if (bookingDetails && bookingDetails.userEmail) {
        await emailService.sendStatusUpdate(bookingDetails, newStatus);
      }
    } catch (error) {
      console.error('Error sending booking status update email:', error);
    }
  }

  // Get booking details for email (helper method)
  private static async getBookingDetailsForEmail(bookingId: string) {
    try {
      // Get booking with user email
      const bookingRecord = await db
        .select({
          booking: bookings,
          userEmail: users.email,
        })
        .from(bookings)
        .leftJoin(users, eq(bookings.userID, users.userID))
        .where(eq(bookings.bookingID, parseInt(bookingId)))
        .limit(1);

      if (!bookingRecord.length) return null;

      const { booking, userEmail } = bookingRecord[0];
      
      if (!userEmail) return null;

      // Get train details
      const trainDetails = await db
        .select({
          trainID: trains.trainID,
          trainName: trains.trainName,
          trainNumber: trains.trainNumber,
        })
        .from(trains)
        .where(eq(trains.trainID, booking.trainID))
        .limit(1);

      // Get station details
      const [sourceStation, destinationStation] = await Promise.all([
        db.select({
          stationID: stations.stationID,
          stationCode: stations.stationCode,
          stationName: stations.stationName,
        }).from(stations).where(eq(stations.stationID, booking.sourceStationID)).limit(1),
        
        db.select({
          stationID: stations.stationID,
          stationCode: stations.stationCode,
          stationName: stations.stationName,
        }).from(stations).where(eq(stations.stationID, booking.destinationStationID)).limit(1)
      ]);

      // Get passengers
      const passengerData = await db
        .select()
        .from(passengers)
        .where(eq(passengers.bookingID, booking.bookingID));

      return {
        booking,
        train: trainDetails[0],
        sourceStation: sourceStation[0],
        destinationStation: destinationStation[0],
        passengers: passengerData.map(p => ({
          name: p.passengerName,
          age: p.age,
          gender: p.gender
        })),
        userEmail
      };
    } catch (error) {
      console.error('Error getting booking details for email:', error);
      return null;
    }
  }

  // Generate PNR number
  private static generatePNR(): string {
    const timestamp = Date.now().toString();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return timestamp.slice(-7) + random;
  }

  // Get booking statistics
  static async getBookingStats() {
    return await db
      .select({
        total: eq(bookings.bookingStatus, 'Confirmed'),
        cancelled: eq(bookings.bookingStatus, 'Cancelled'),
        rac: eq(bookings.bookingStatus, 'RAC'),
        waiting: eq(bookings.bookingStatus, 'Waitlisted'),
      })
      .from(bookings);
  }
}