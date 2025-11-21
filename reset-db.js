import postgres from 'postgres';
import * as dotenv from 'dotenv';

dotenv.config();

const sql = postgres(process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/trainticket');

async function resetDatabase() {
  try {
    console.log('🗑️  Dropping all tables...');
    
    // Drop all tables in the public schema
    await sql`DROP SCHEMA public CASCADE`;
    console.log('✅ Schema dropped');
    
    // Recreate the public schema
    await sql`CREATE SCHEMA public`;
    console.log('✅ Schema recreated');
    
    console.log('🎉 Database reset complete!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error resetting database:', error);
    process.exit(1);
  }
}

resetDatabase();
