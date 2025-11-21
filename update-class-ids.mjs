// Update incorrect class IDs in existing bookings
import { db } from './dist/index.js';
import { bookings } from './shared/schema.js';
import { eq, and } from 'drizzle-orm';

async function updateClassIds() {
  try {
    console.log('🔧 Starting class ID correction...');
    
    // First, let's update bookings that show AC Chair Car but use wrong class ID
    // From server logs: AC Chair Car bookings are using classID: 24 (should be 25)
    console.log('Updating AC Chair Car bookings...');
    
    const acChairCarUpdate = await db
      .update(bookings)
      .set({ classID: 25 })
      .where(
        and(
          eq(bookings.trainID, 25), // Mumbai Shatabdi Express
          eq(bookings.classID, 24),  // Wrong class ID (Sleeper)
          eq(bookings.journeyDate, '2025-11-27') // Specific journey date
        )
      );
    
    console.log('✅ Updated AC Chair Car bookings');
    
    // Also update any Executive Chair Car bookings with wrong IDs
    const execChairCarUpdate = await db
      .update(bookings)
      .set({ classID: 27 })
      .where(
        and(
          eq(bookings.trainID, 25),
          eq(bookings.classID, 24), // If any EC bookings also have wrong ID
          eq(bookings.journeyDate, '2025-11-27')
        )
      );
    
    console.log('✅ Updated Executive Chair Car bookings');
    
    console.log('🎉 Class ID correction completed!');
    
  } catch (error) {
    console.error('❌ Error updating class IDs:', error);
  }
}

updateClassIds();