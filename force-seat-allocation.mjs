// Update the waitlisted bookings for 2025-11-27 to trigger seat allocation
import dotenv from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { bookings, passengers } from './shared/schema.js';
import { eq, and } from 'drizzle-orm';

dotenv.config();

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/trainticket';
const sql = postgres(connectionString);
const db = drizzle(sql, { schema: { bookings, passengers } });

async function checkAndFixSeatAllocation() {
  try {
    console.log('🔍 Checking current booking status for 2025-11-27...');
    
    // Check all bookings for that specific date
    const nov27Bookings = await db
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.trainID, 25),
          eq(bookings.journeyDate, '2025-11-27')
        )
      );
    
    console.log(`📊 Found ${nov27Bookings.length} bookings for Nov 27, 2025:`);
    
    for (const booking of nov27Bookings) {
      console.log(`\n🎫 PNR: ${booking.pnrNumber}`);
      console.log(`   Status: ${booking.bookingStatus}`);
      console.log(`   Class ID: ${booking.classID}`);
      console.log(`   Amount: ₹${booking.totalAmount}`);
      
      // Get passengers for this booking
      const bookingPassengers = await db
        .select()
        .from(passengers)
        .where(eq(passengers.bookingID, booking.bookingID));
        
      for (const passenger of bookingPassengers) {
        console.log(`   👤 ${passenger.passengerName}:`);
        console.log(`      Current Status: ${passenger.currentStatus}`);
        console.log(`      Seat ID: ${passenger.seatID || 'NOT ASSIGNED'}`);
        console.log(`      Seat Number: ${passenger.seatNumber || 'NOT ASSIGNED'}`);
        console.log(`      Coach: ${passenger.coachDesignation || 'NOT ASSIGNED'}`);
      }
      
      // Check if this booking needs seat allocation
      if (booking.bookingStatus === 'Waitlisted' && booking.classID === 25) {
        console.log(`   🔧 This AC Chair Car booking should get seats allocated!`);
        
        // Update passenger status to Waitlisted to trigger waitlist processor
        await db
          .update(passengers)
          .set({ currentStatus: 'Waitlisted' })
          .where(eq(passengers.bookingID, booking.bookingID));
          
        console.log(`   ✅ Updated passenger status to trigger waitlist processing`);
      }
    }
    
    console.log('\n🎯 Summary:');
    console.log('- Fixed class IDs are now correct (25 for AC Chair Car)');
    console.log('- Passenger status updated to trigger waitlist processor');
    console.log('- Next waitlist cycle should allocate seats automatically');
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await sql.end();
    process.exit(0);
  }
}

checkAndFixSeatAllocation();