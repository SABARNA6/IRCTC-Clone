import { db } from '../db';
import { bookings, passengers } from '../../shared/schema';
import { eq, sql, and } from 'drizzle-orm';

async function findBookingsWithNoWaitlist() {
  try {
    console.log('🔍 Finding bookings with no waitlisted passengers...\n');
    
    // Query to find bookings where all passengers are confirmed (no waitlist)
    const result = await db
      .select({
        bookingID: bookings.bookingID,
        pnrNumber: bookings.pnrNumber,
        bookingStatus: bookings.bookingStatus,
        journeyDate: bookings.journeyDate,
        bookingDate: bookings.bookingDate,
        totalPassengers: bookings.totalPassengers,
        totalAmount: bookings.totalAmount,
        userID: bookings.userID,
        trainID: bookings.trainID,
        classID: bookings.classID
      })
      .from(bookings)
      .where(
        sql`NOT EXISTS (
          SELECT 1 FROM passengers p 
          WHERE p.booking_id = ${bookings.bookingID} 
          AND p.current_status = 'Waitlisted'
        )`
      )
      .orderBy(bookings.bookingDate)
      .limit(20);

    console.log(`📊 Found ${result.length} bookings with no waitlisted passengers:\n`);

    if (result.length === 0) {
      console.log('❌ No bookings found with zero waitlisted passengers');
      return;
    }

    // Display results in a formatted table
    console.table(result.map(booking => ({
      'Booking ID': booking.bookingID,
      'PNR': booking.pnrNumber,
      'Status': booking.bookingStatus,
      'Journey Date': booking.journeyDate,
      'Total Passengers': booking.totalPassengers,
      'Amount': `₹${booking.totalAmount}`,
      'Train ID': booking.trainID,
      'Class ID': booking.classID
    })));

    // Also get detailed passenger information for these bookings
    console.log('\n🧑‍🤝‍🧑 Passenger details for these bookings:\n');
    
    for (const booking of result.slice(0, 5)) { // Show details for first 5 bookings
      const passengerDetails = await db
        .select({
          passengerID: passengers.passengerID,
          passengerName: passengers.passengerName,
          age: passengers.age,
          gender: passengers.gender,
          currentStatus: passengers.currentStatus,
          seatNumber: passengers.seatNumber,
          coachDesignation: passengers.coachDesignation
        })
        .from(passengers)
        .where(eq(passengers.bookingID, booking.bookingID));

      console.log(`📋 PNR ${booking.pnrNumber} (${passengerDetails.length} passengers):`);
      passengerDetails.forEach(p => {
        console.log(`  • ${p.passengerName} (${p.age}y, ${p.gender}) - Status: ${p.currentStatus} - Seat: ${p.seatNumber || 'Not assigned'}`);
      });
      console.log('');
    }

    // Summary statistics
    const confirmedCount = result.filter(b => b.bookingStatus === 'Confirmed').length;
    const waitlistedCount = result.filter(b => b.bookingStatus === 'Waitlisted').length;
    const cancelledCount = result.filter(b => b.bookingStatus === 'Cancelled').length;

    console.log('📈 Summary:');
    console.log(`  • Confirmed bookings: ${confirmedCount}`);
    console.log(`  • Waitlisted bookings: ${waitlistedCount}`);
    console.log(`  • Cancelled bookings: ${cancelledCount}`);
    console.log(`  • Total bookings with no waitlist: ${result.length}`);

  } catch (error) {
    console.error('❌ Error querying bookings:', error);
  } finally {
    console.log('\n✅ Query completed');
    process.exit(0);
  }
}

// Run the query
findBookingsWithNoWaitlist();