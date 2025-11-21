import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import dotenv from 'dotenv';
import { bookings, passengers } from './shared/schema.js';
import { eq, and } from 'drizzle-orm';

dotenv.config();

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/trainticket';
const sql = postgres(connectionString);
const db = drizzle(sql, { schema: { bookings, passengers } });

async function fixClassIdIssue() {
  try {
    console.log('🔧 Fixing class ID mapping issue...');
    
    // The issue: Chennai → Mumbai AC Chair Car bookings use classID 24 instead of 25
    // From server logs, we know:
    // - Train 25 (Mumbai Shatabdi)
    // - Amount ₹860 = AC Chair Car
    // - Amount ₹1578 = Executive Chair Car
    
    console.log('📊 Checking current bookings...');
    
    // Check problematic bookings
    const problematicBookings = await db
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.trainID, 25),
          eq(bookings.classID, 24), // Wrong class ID
          eq(bookings.journeyDate, '2025-11-27')
        )
      );
    
    console.log('Found', problematicBookings.length, 'bookings with incorrect class ID');
    
    for (const booking of problematicBookings) {
      const amount = parseFloat(booking.totalAmount);
      let correctClassId;
      let className;
      
      if (amount >= 800 && amount <= 900) {
        correctClassId = 25; // AC Chair Car
        className = 'AC Chair Car';
      } else if (amount >= 1500 && amount <= 1600) {
        correctClassId = 27; // Executive Chair Car  
        className = 'Executive Chair Car';
      } else {
        console.log('⚠️ Unknown amount:', amount, 'for booking', booking.pnrNumber);
        continue;
      }
      
      console.log(`🔄 Updating booking ${booking.pnrNumber} (₹${amount}) → ${className} (classID: ${correctClassId})`);
      
      await db
        .update(bookings)
        .set({ classID: correctClassId })
        .where(eq(bookings.bookingID, booking.bookingID));
    }
    
    console.log('✅ Class ID correction completed!');
    console.log('💡 Next step: Bookings should now find correct seats and be confirmed');
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await sql.end();
    process.exit(0);
  }
}

fixClassIdIssue();