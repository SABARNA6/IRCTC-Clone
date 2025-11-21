import postgres from 'postgres';
import dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/trainticket';
const sql = postgres(connectionString);

async function fixClassIdIssue() {
  try {
    console.log('🔧 Fixing class ID mapping issue...');
    
    // Check current problematic bookings
    const problematicBookings = await sql`
      SELECT booking_id, pnr_number, train_id, class_id, total_amount, journey_date, booking_status
      FROM bookings 
      WHERE train_id = 25 
        AND class_id = 24 
        AND journey_date = '2025-11-27'
        AND booking_status = 'Waitlisted'
    `;
    
    console.log(`📊 Found ${problematicBookings.length} bookings with incorrect class ID:`);
    
    for (const booking of problematicBookings) {
      console.log(`  - PNR: ${booking.pnr_number}, Amount: ₹${booking.total_amount}`);
    }
    
    // Fix AC Chair Car bookings (₹800-900 range) → classID 25
    const acChairFixResult = await sql`
      UPDATE bookings 
      SET class_id = 25
      WHERE train_id = 25 
        AND class_id = 24 
        AND journey_date = '2025-11-27'
        AND booking_status = 'Waitlisted'
        AND CAST(total_amount AS NUMERIC) BETWEEN 800 AND 900
    `;
    
    console.log(`✅ Updated ${acChairFixResult.count} AC Chair Car bookings to use classID 25`);
    
    // Fix Executive Chair Car bookings (₹1500-1600 range) → classID 27
    const execChairFixResult = await sql`
      UPDATE bookings 
      SET class_id = 27
      WHERE train_id = 25 
        AND class_id = 24 
        AND journey_date = '2025-11-27'
        AND booking_status = 'Waitlisted'
        AND CAST(total_amount AS NUMERIC) BETWEEN 1500 AND 1600
    `;
    
    console.log(`✅ Updated ${execChairFixResult.count} Executive Chair Car bookings to use classID 27`);
    
    // Verify the fix
    const fixedBookings = await sql`
      SELECT booking_id, pnr_number, class_id, total_amount, 
             CASE 
               WHEN class_id = 25 THEN 'AC Chair Car'
               WHEN class_id = 27 THEN 'Executive Chair Car'
               ELSE 'Unknown'
             END as class_name
      FROM bookings 
      WHERE train_id = 25 
        AND journey_date = '2025-11-27'
        AND booking_status = 'Waitlisted'
        AND class_id IN (25, 27)
    `;
    
    console.log(`\n📋 Verification - Updated bookings:`);
    for (const booking of fixedBookings) {
      console.log(`  ✅ PNR: ${booking.pnr_number} → ${booking.class_name} (classID: ${booking.class_id})`);
    }
    
    console.log('\n🎉 Fix completed! The waitlist processor should now find seats and confirm these bookings.');
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await sql.end();
  }
}

fixClassIdIssue();