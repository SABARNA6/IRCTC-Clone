import { db } from '../db';
import { bookings, passengers, trains, trainClasses, stations, users } from '../../shared/schema';
import { eq, and } from 'drizzle-orm';

async function createActualWaitlist() {
  try {
    console.log('🔧 Creating actual waitlisted passengers...\n');
    
    // First, let's update some existing bookings to have proper waitlisted passengers
    console.log('1️⃣ Updating existing passengers to waitlisted status...');
    
    // Update some passengers in booking 13 and 14 to be waitlisted
    const updatedPassengers = await db
      .update(passengers)
      .set({
        currentStatus: 'Waitlisted',
        waitingListPosition: 1,
        seatID: null,
        seatNumber: null,
        coachDesignation: null
      })
      .where(
        and(
          eq(passengers.bookingID, 13),
          eq(passengers.passengerName, 'x23456')
        )
      )
      .returning();
    
    console.log(`✅ Updated ${updatedPassengers.length} passenger(s) to waitlisted status`);
    
    // Create a completely new waitlisted booking
    console.log('\n2️⃣ Creating new waitlisted booking...');
    
    // Get test data
    const testUser = await db
      .select()
      .from(users)
      .where(eq(users.email, 'test@example.com'))
      .limit(1);
    
    const testTrain = await db
      .select()
      .from(trains)
      .limit(1);
    
    const testClass = await db
      .select()
      .from(trainClasses)
      .where(eq(trainClasses.classCode, 'SL'))
      .limit(1);
    
    const testStations = await db
      .select()
      .from(stations)
      .limit(2);
    
    if (testUser.length === 0 || testTrain.length === 0 || testClass.length === 0 || testStations.length < 2) {
      console.log('❌ Required test data not found, creating new test booking...');
      
      // Create new test booking directly
      const newBooking = await db
        .insert(bookings)
        .values({
          pnrNumber: 'WL' + Math.floor(Math.random() * 100000).toString().padStart(5, '0'),
          userID: 1, // Use existing user
          trainID: 25, // Mumbai Shatabdi Express
          classID: 24, // Sleeper class (SL)
          sourceStationID: 44, // Howrah Junction
          destinationStationID: 42, // Mumbai Central
          journeyDate: new Date('2025-11-25').toISOString().split('T')[0],
          bookingStatus: 'Waitlisted',
          totalPassengers: 2,
          totalAmount: '1000.00',
          bookingChannel: 'Website'
        })
        .returning();
      
      console.log(`✅ Created new booking: PNR ${newBooking[0].pnrNumber}`);
      
      // Add waitlisted passengers
      const waitlistedPassengers = await db
        .insert(passengers)
        .values([
          {
            bookingID: newBooking[0].bookingID,
            passengerName: 'Alice Waitlist',
            age: 25,
            gender: 'Female',
            berthPreference: 'Lower',
            currentStatus: 'Waitlisted',
            waitingListPosition: 1,
            passengerIDType: 'Aadhaar',
            passengerIDNumber: '123456789012',
            seatID: null,
            seatNumber: null,
            coachDesignation: null
          },
          {
            bookingID: newBooking[0].bookingID,
            passengerName: 'Bob Waitlist',
            age: 30,
            gender: 'Male', 
            berthPreference: 'Upper',
            currentStatus: 'Waitlisted',
            waitingListPosition: 2,
            passengerIDType: 'Aadhaar',
            passengerIDNumber: '123456789013',
            seatID: null,
            seatNumber: null,
            coachDesignation: null
          }
        ])
        .returning();
      
      console.log(`✅ Created ${waitlistedPassengers.length} waitlisted passengers`);
    }
    
    // Create another waitlisted booking for different train/class
    console.log('\n3️⃣ Creating second waitlisted booking...');
    
    const newBooking2 = await db
      .insert(bookings)
      .values({
        pnrNumber: 'WL' + Math.floor(Math.random() * 100000).toString().padStart(5, '0'),
        userID: 1,
        trainID: 21, // Different train
        classID: 21, // AC 1st class
        sourceStationID: 51, // Agra Cantt
        destinationStationID: 44, // Howrah Junction
        journeyDate: new Date('2025-11-26').toISOString().split('T')[0],
        bookingStatus: 'Waitlisted',
        totalPassengers: 1,
        totalAmount: '3500.00',
        bookingChannel: 'Website'
      })
      .returning();
    
    const waitlistedPassenger = await db
      .insert(passengers)
      .values({
        bookingID: newBooking2[0].bookingID,
        passengerName: 'Charlie Waitlist',
        age: 45,
        gender: 'Male',
        berthPreference: 'Lower',
        currentStatus: 'Waitlisted',
        waitingListPosition: 1,
        passengerIDType: 'PAN',
        passengerIDNumber: 'ABCDE1234F',
        seatID: null,
        seatNumber: null,
        coachDesignation: null
      })
      .returning();
    
    console.log(`✅ Created booking PNR ${newBooking2[0].pnrNumber} with 1 waitlisted passenger`);
    
    // Now check the current waitlist status
    console.log('\n4️⃣ Verifying waitlisted passengers...');
    
    const currentWaitlist = await db
      .select({
        passengerID: passengers.passengerID,
        passengerName: passengers.passengerName,
        bookingID: passengers.bookingID,
        currentStatus: passengers.currentStatus,
        waitingListPosition: passengers.waitingListPosition,
        pnrNumber: bookings.pnrNumber,
        trainID: bookings.trainID,
        journeyDate: bookings.journeyDate
      })
      .from(passengers)
      .leftJoin(bookings, eq(passengers.bookingID, bookings.bookingID))
      .where(eq(passengers.currentStatus, 'Waitlisted'))
      .orderBy(passengers.waitingListPosition);
    
    console.log(`\n✅ Current waitlisted passengers: ${currentWaitlist.length}`);
    
    if (currentWaitlist.length > 0) {
      console.table(currentWaitlist);
    }
    
    console.log('\n🎯 Summary:');
    console.log(`• Created/updated waitlisted passengers: ${currentWaitlist.length}`);
    console.log('• Waitlist service should now have passengers to process');
    console.log('• Next waitlist processing cycle should pick up these passengers');
    
  } catch (error) {
    console.error('❌ Error creating waitlist:', error);
  } finally {
    console.log('\n✅ Waitlist creation completed');
    process.exit(0);
  }
}

// Run the script
createActualWaitlist();