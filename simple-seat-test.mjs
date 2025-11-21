import { db } from './server/db.js';
import { passengers, bookings, trainSeats } from './shared/schema.js';
import { eq, and } from 'drizzle-orm';

async function testSeatAllocation() {
  try {
    console.log('🔍 Testing Seat Allocation Integration...');
    
    // Check confirmed passengers
    const confirmedPassengers = await db
      .select({
        passengerID: passengers.passengerID,
        passengerName: passengers.passengerName,
        seatID: passengers.seatID,
        currentStatus: passengers.currentStatus,
        bookingStatus: bookings.bookingStatus
      })
      .from(passengers)
      .leftJoin(bookings, eq(passengers.bookingID, bookings.bookingID))
      .where(eq(bookings.bookingStatus, 'Confirmed'))
      .limit(10);

    console.log(`\n📋 Found ${confirmedPassengers.length} confirmed passengers:`);
    
    let withSeats = 0;
    let withoutSeats = 0;
    
    confirmedPassengers.forEach(p => {
      if (p.seatID) {
        withSeats++;
        console.log(`✅ ${p.passengerName} - seatID: ${p.seatID}, status: ${p.currentStatus}`);
      } else {
        withoutSeats++;
        console.log(`❌ ${p.passengerName} - NO SEAT ID, status: ${p.currentStatus}`);
      }
    });
    
    console.log(`\n📊 Summary:`);
    console.log(`  ✅ With seat assignment: ${withSeats}`);
    console.log(`  ❌ Without seat assignment: ${withoutSeats}`);
    
    if (withSeats > 0) {
      console.log(`\n✅ Seat allocation algorithm is working - seatID properly integrated!`);
    } else {
      console.log(`\n⚠️ No seat assignments found - algorithm may need improvement`);
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    process.exit(0);
  }
}

testSeatAllocation();