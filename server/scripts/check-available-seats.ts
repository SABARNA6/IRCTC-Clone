import { db } from '../db';
import { seatAvailability, trains, trainClasses, trainSeats, trainCoaches, passengers } from '../../shared/schema';
import { eq, gt, and, sql, isNull } from 'drizzle-orm';

async function checkAvailableSeats() {
  try {
    console.log('🚂 Checking trains with available seats...\n');
    
    // First check seat availability table
    const availableSeats = await db
      .select({
        trainID: seatAvailability.trainID,
        trainName: trains.trainName,
        trainNumber: trains.trainNumber,
        className: trainClasses.className,
        availableSeats: seatAvailability.availableSeats,
        journeyDate: seatAvailability.journeyDate,
        sourceStationID: seatAvailability.sourceStationID,
        destinationStationID: seatAvailability.destinationStationID
      })
      .from(seatAvailability)
      .leftJoin(trains, eq(seatAvailability.trainID, trains.trainID))
      .leftJoin(trainClasses, eq(seatAvailability.classID, trainClasses.classID))
      .where(gt(seatAvailability.availableSeats, 0))
      .orderBy(seatAvailability.availableSeats);
    
    if (availableSeats.length === 0) {
      console.log('❌ No entries in seat availability table with available seats');
    } else {
      console.log(`📊 Found ${availableSeats.length} seat availability entries with available seats:\n`);
      
      for (const seat of availableSeats) {
        console.log(`🚂 ${seat.trainName} (${seat.trainNumber})`);
        console.log(`   📅 Journey Date: ${seat.journeyDate}`);
        console.log(`   🎫 Class: ${seat.className}`);
        console.log(`   🪑 Available Seats: ${seat.availableSeats}`);
        console.log(`   📍 Route: Station ${seat.sourceStationID} → Station ${seat.destinationStationID}`);
        console.log('');
      }
    }
    
    console.log('\n' + '='.repeat(60) + '\n');
    
    // Check actual unallocated train seats
    console.log('🔍 Checking actual unallocated train seats...\n');
    
    const unallocatedSeats = await db
      .select({
        trainName: trains.trainName,
        trainNumber: trains.trainNumber,
        className: trainClasses.className,
        seatNumber: trainSeats.seatNumber,
        seatType: trainSeats.seatType,
        isWindowSeat: trainSeats.isWindowSeat,
        coachDesignation: trainCoaches.coachDesignation,
        seatID: trainSeats.seatID
      })
      .from(trainSeats)
      .leftJoin(trainCoaches, eq(trainSeats.coachID, trainCoaches.coachID))
      .leftJoin(trains, eq(trainCoaches.trainID, trains.trainID))
      .leftJoin(trainClasses, eq(trainCoaches.classID, trainClasses.classID))
      .leftJoin(passengers, and(
        eq(trainSeats.seatID, passengers.seatID),
        sql`passengers.current_status IN ('Confirmed', 'RAC')`
      ))
      .where(and(
        eq(trainSeats.isActive, true),
        isNull(passengers.passengerID)
      ))
      .orderBy(trains.trainName, trainClasses.className, trainSeats.seatNumber)
      .limit(25);
    
    if (unallocatedSeats.length === 0) {
      console.log('❌ No unallocated train seats found');
    } else {
      console.log(`🪑 Found ${unallocatedSeats.length} unallocated seats (showing first 25):\n`);
      
      let currentTrain = '';
      let currentClass = '';
      
      for (const seat of unallocatedSeats) {
        const trainKey = `${seat.trainName} (${seat.trainNumber})`;
        
        if (trainKey !== currentTrain || seat.className !== currentClass) {
          currentTrain = trainKey;
          currentClass = seat.className;
          console.log(`\n🚂 ${trainKey} - ${seat.className}`);
        }
        
        const windowIndicator = seat.isWindowSeat ? '🪟' : '  ';
        console.log(`   ${windowIndicator} Seat ${seat.seatNumber} (${seat.coachDesignation}) - ${seat.seatType} [ID: ${seat.seatID}]`);
      }
    }
    
    // Summary count by train
    console.log('\n' + '='.repeat(60) + '\n');
    console.log('📈 Summary of available seats by train:\n');
    
    const summarySeats = await db
      .select({
        trainName: trains.trainName,
        trainNumber: trains.trainNumber,
        className: trainClasses.className,
        totalSeats: sql`COUNT(*)`.as('total_seats')
      })
      .from(trainSeats)
      .leftJoin(trainCoaches, eq(trainSeats.coachID, trainCoaches.coachID))
      .leftJoin(trains, eq(trainCoaches.trainID, trains.trainID))
      .leftJoin(trainClasses, eq(trainCoaches.classID, trainClasses.classID))
      .leftJoin(passengers, and(
        eq(trainSeats.seatID, passengers.seatID),
        sql`passengers.current_status IN ('Confirmed', 'RAC')`
      ))
      .where(and(
        eq(trainSeats.isActive, true),
        isNull(passengers.passengerID)
      ))
      .groupBy(trains.trainName, trains.trainNumber, trainClasses.className)
      .orderBy(trains.trainName, trainClasses.className);
    
    if (summarySeats.length > 0) {
      for (const summary of summarySeats) {
        console.log(`🚂 ${summary.trainName} (${summary.trainNumber}) - ${summary.className}: ${summary.totalSeats} available seats`);
      }
    } else {
      console.log('❌ No available seats found in any train');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    process.exit(0);
  }
}

checkAvailableSeats();