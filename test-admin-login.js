import { db } from './server/db.js';
import { users } from './shared/schema.js';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcrypt';

async function testAdminLogin() {
  try {
    const username = 'admin';
    const password = 'admin123';
    
    console.log('Testing admin login...');
    console.log('Username:', username);
    console.log('Password:', password);
    
    const user = await db.select().from(users).where(eq(users.username, username)).limit(1);
    
    if (user.length === 0) {
      console.log('❌ User not found');
      return;
    }
    
    const userData = user[0];
    console.log('\n✅ User found:');
    console.log('- Username:', userData.username);
    console.log('- Email:', userData.email);
    console.log('- isAdmin:', userData.isAdmin);
    console.log('- isActive:', userData.isActive);
    console.log('- Password Hash:', userData.passwordHash);
    console.log('- Salt:', userData.salt);
    
    // Test password
    const isValid = await bcrypt.compare(password, userData.passwordHash);
    console.log('\n🔐 Password verification:', isValid ? '✅ VALID' : '❌ INVALID');
    
    if (!isValid) {
      // Try hashing the password with the same salt
      const testHash = await bcrypt.hash(password, userData.salt);
      console.log('\nTest hash with same salt:', testHash);
      console.log('Stored hash:', userData.passwordHash);
      console.log('Match:', testHash === userData.passwordHash);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

testAdminLogin();
