import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '../../shared/schema'; // <- project-root shared/schema.ts

// Database connection test utility
export class DatabaseConnectionTest {
  private client: postgres.Sql<{}> | null = null;
  private db: any = null;

  constructor() {
    const databaseUrl = process.env.DATABASE_URL;
    
    if (!databaseUrl) {
      throw new Error('DATABASE_URL environment variable is not set');
    }

    console.log('🔗 Attempting to connect to:', this.sanitizeUrl(databaseUrl));
    
    try {
      this.client = postgres(databaseUrl, {
        max: 1, // Limit connections for testing
        idle_timeout: 20,
        connect_timeout: 10,
      });
      
      this.db = drizzle(this.client, { schema });
    } catch (error) {
      console.error('❌ Failed to initialize database connection:', error);
      throw error;
    }
  }

  // Remove password from URL for logging
  private sanitizeUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      urlObj.password = '***';
      return urlObj.toString();
    } catch {
      return 'Invalid URL format';
    }
  }

  // Test basic connection
  async testConnection(): Promise<boolean> {
    try {
      console.log('🔍 Testing database connection...');
      
      if (!this.client) {
        throw new Error('Database client not initialized');
      }

      // Simple query to test connection
      const result = await this.client`SELECT 1 as test`;
      
      if (result && result.length > 0 && result[0].test === 1) {
        console.log('✅ Database connection successful!');
        return true;
      } else {
        console.log('❌ Database connection failed - unexpected result');
        return false;
      }
    } catch (error: any) {
      console.error('❌ Database connection failed:', error);
      console.error('📋 Error details:', {
        message: error?.message || 'Unknown error',
        code: error?.code || 'No code',
        severity: error?.severity || 'Unknown severity',
        detail: error?.detail || 'No details'
      });
      return false;
    }
  }

  // Test if database exists and has tables
  async testDatabaseStructure(): Promise<void> {
    try {
      console.log('🏗️  Checking database structure...');
      
      if (!this.client) {
        throw new Error('Database client not initialized');
      }

      // Check if database exists and we can query information_schema
      const tables = await this.client`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public'
        ORDER BY table_name
      `;

      console.log(`📊 Found ${tables.length} tables in database:`);
      
      if (tables.length === 0) {
        console.log('⚠️  No tables found. You may need to run database migrations.');
        console.log('🔧 Run: npm run db:push');
      } else {
        const tableNames = tables.map(t => t.table_name);
        console.log('📋 Tables:', tableNames.join(', '));
        
        // Check for key IRCTC tables
        const keyTables = ['users', 'trains', 'stations', 'bookings'];
        const missingTables = keyTables.filter(table => !tableNames.includes(table));
        
        if (missingTables.length > 0) {
          console.log('⚠️  Missing key tables:', missingTables.join(', '));
          console.log('🔧 Run: npm run db:push to create missing tables');
        } else {
          console.log('✅ All key IRCTC tables are present!');
        }
      }
    } catch (error) {
      console.error('❌ Failed to check database structure:', error);
    }
  }

  // Test data access with Drizzle ORM
  async testDrizzleORM(): Promise<void> {
    try {
      console.log('🔍 Testing Drizzle ORM access...');
      
      if (!this.db) {
        throw new Error('Drizzle database not initialized');
      }

      // Try to query a simple table
      const { users } = schema;
      
      if (users) {
        const userCount = await this.db
          .select()
          .from(users)
          .limit(1);
        
        console.log('✅ Drizzle ORM connection working!');
        console.log(`📊 Sample query successful (found ${userCount.length} users in first row)`);
      } else {
        console.log('⚠️  Users schema not found in Drizzle setup');
      }
    } catch (error: any) {
      if (error?.message?.includes('relation') && error?.message?.includes('does not exist')) {
        console.log('⚠️  Tables not created yet. Run: npm run db:push');
      } else {
        console.error('❌ Drizzle ORM test failed:', error);
      }
    }
  }

  // Check PostgreSQL server info
  async checkServerInfo(): Promise<void> {
    try {
      console.log('ℹ️  Checking PostgreSQL server info...');
      
      if (!this.client) {
        throw new Error('Database client not initialized');
      }

      const version = await this.client`SELECT version()`;
      const currentDb = await this.client`SELECT current_database()`;
      const currentUser = await this.client`SELECT current_user`;
      
      console.log('📋 PostgreSQL Server Info:');
      console.log('   Version:', version[0]?.version?.split(' ').slice(0, 2).join(' ') || 'Unknown');
      console.log('   Database:', currentDb[0]?.current_database || 'Unknown');
      console.log('   User:', currentUser[0]?.current_user || 'Unknown');
      
    } catch (error) {
      console.error('❌ Failed to get server info:', error);
    }
  }

  // Run comprehensive database test
  async runFullTest(): Promise<boolean> {
    console.log('🚀 Starting comprehensive database connection test...\n');
    
    try {
      // Test 1: Basic connection
      const connectionOk = await this.testConnection();
      if (!connectionOk) {
        return false;
      }

      console.log('');

      // Test 2: Server info
      await this.checkServerInfo();
      
      console.log('');

      // Test 3: Database structure
      await this.testDatabaseStructure();
      
      console.log('');

      // Test 4: Drizzle ORM
      await this.testDrizzleORM();
      
      console.log('\n✅ Database connection test completed successfully!');
      return true;
      
    } catch (error) {
      console.error('\n❌ Database connection test failed:', error);
      return false;
    } finally {
      await this.close();
    }
  }

  // Close database connection
  async close(): Promise<void> {
    try {
      if (this.client) {
        await this.client.end();
        console.log('🔒 Database connection closed');
      }
    } catch (error) {
      console.error('⚠️  Error closing database connection:', error);
    }
  }
}

// CLI function to run the test
export async function testDatabaseConnection(): Promise<void> {
  try {
    const tester = new DatabaseConnectionTest();
    await tester.runFullTest();
  } catch (error) {
    console.error('💥 Failed to run database test:', error);
    process.exit(1);
  }
}