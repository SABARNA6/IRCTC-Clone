import postgres from 'postgres';
import * as dotenv from 'dotenv';

dotenv.config();

const sql = postgres(process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/trainticket');

async function makeAdmin() {
  try {
    console.log('🔐 Setting admin privileges for user: admin');
    
    const result = await sql`
      UPDATE users 
      SET is_admin = true 
      WHERE username = 'admin'
      RETURNING user_id, username, email, is_admin
    `;
    
    if (result.length > 0) {
      console.log('✅ Admin privileges granted successfully!');
      console.log('📋 User details:', result[0]);
    } else {
      console.log('❌ User "admin" not found');
    }
    
    await sql.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error setting admin privileges:', error);
    await sql.end();
    process.exit(1);
  }
}

makeAdmin();
