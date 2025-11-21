import { db } from '../db';
import { bookings, passengers } from '../../shared/schema';
import { eq, and } from 'drizzle-orm';

async function checkWaitlistStatus() {
  try {
    console.log('🔍 Checking waitlist status in detail...\n');
    
    // Check for passengers with waitlisted status
    const waitlistedPassengers = await db
      .select({
        passengerID: passengers.passengerID,
        bookingID: passengers.bookingID,
        passengerName: passengers.passengerName,
        currentStatus: passengers.currentStatus,
        waitingListPosition: passengers.waitingListPosition,
        seatID: passengers.seatID,
        seatNumber: passengers.seatNumber
      })
      .from(passengers)
      .where(eq(passengers.currentStatus, 'Waitlisted'));

    console.log(`📋 Passengers with 'Waitlisted' status: ${waitlistedPassengers.length}`);
    
    if (waitlistedPassengers.length > 0) {
      console.table(waitlistedPassengers);
    } else {
      console.log('❌ No passengers found with Waitlisted status\n');
    }

    // Check booking statuses
    const bookingStatuses = await db
      .select({
        bookingStatus: bookings.bookingStatus,
        count: db.select().from(bookings).where(eq(bookings.bookingStatus, bookings.bookingStatus))
      })
      .from(bookings);

    console.log('📊 Booking status distribution:');
    
    const statusCounts = await db
      .selectDistinct({
        status: bookings.bookingStatus
      })
      .from(bookings);

    for (const status of statusCounts) {
      const count = await db
        .select()
        .from(bookings)
        .where(eq(bookings.bookingStatus, status.status));
      console.log(`  • ${status.status}: ${count.length} bookings`);
    }

    // Check passenger status distribution  
    console.log('\n👥 Passenger status distribution:');
    
    const passengerStatuses = await db
      .selectDistinct({
        status: passengers.currentStatus
      })
      .from(passengers);

    for (const status of passengerStatuses) {
      const count = await db
        .select()
        .from(passengers)
        .where(eq(passengers.currentStatus, status.status));
      console.log(`  • ${status.status}: ${count.length} passengers`);
    }

    // Check for inconsistencies
    console.log('\n🔍 Checking for booking/passenger status inconsistencies...');
    
    const inconsistentBookings = await db
      .select({
        bookingID: bookings.bookingID,
        pnrNumber: bookings.pnrNumber,
        bookingStatus: bookings.bookingStatus,
        passengerName: passengers.passengerName,
        passengerStatus: passengers.currentStatus,
        seatAssigned: passengers.seatNumber
      })
      .from(bookings)
      .leftJoin(passengers, eq(bookings.bookingID, passengers.bookingID))
      .where(
        and(
          eq(bookings.bookingStatus, 'Waitlisted'),
          eq(passengers.currentStatus, 'Confirmed')
        )
      );

    console.log(`⚠️  Found ${inconsistentBookings.length} inconsistent bookings (Waitlisted booking with Confirmed passengers):`);
    
    if (inconsistentBookings.length > 0) {
      console.table(inconsistentBookings);
    }

  } catch (error) {
    console.error('❌ Error checking waitlist status:', error);
  } finally {
    console.log('\n✅ Status check completed');
    process.exit(0);
  }
}

// Run the check
checkWaitlistStatus();