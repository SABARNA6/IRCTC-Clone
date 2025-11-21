import dotenv from 'dotenv';
dotenv.config();

import { type User, type InsertUser } from "@shared/schema";
import { randomUUID } from "crypto";
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

// Database connection with multiple fallback options
let db: any;
let client: any;
// Exported pg client for raw queries when needed by older code paths
export let pgClient: any = null;

const connectionOptions = [
  'postgresql://postgres:postgres@localhost:5433/trainticket',
];

async function connectToDatabase() {
  const envConnectionString = process.env.DATABASE_URL;
  const connectionsToTry = envConnectionString 
    ? [envConnectionString, ...connectionOptions]
    : connectionOptions;

  for (const connectionString of connectionsToTry) {
    try {
      console.log('Attempting to connect to database:', connectionString.replace(/:[^:]*@/, ':****@'));
      
      client = postgres(connectionString, {
        connection: {
          application_name: 'TrainTicketConnect',
        },
        idle_timeout: 20,
        max_lifetime: 60 * 30,
        connect_timeout: 5,
        max: 1, // Limit connections for testing
      });
      
      // Test the connection
      await client`SELECT 1`;
      
      db = drizzle(client);
      // expose postgres-js client for raw/tagged-template queries
      pgClient = client;
      console.log('✅ Database connection established successfully');
      return;
      
    } catch (error) {
      console.log('❌ Failed to connect with:', connectionString.replace(/:[^:]*@/, ':****@'));
      if (client) {
        try {
          await client.end();
        } catch (e) {
          // Ignore cleanup errors
        }
      }
    }
  }
  
  console.error('🚫 Could not establish database connection with any configuration');
  console.log('📋 Please check:');
  console.log('   1. PostgreSQL is running');
  console.log('   2. Database "trainticket" exists');
  console.log('   3. PostgreSQL user credentials are correct');
  console.log('   4. Update the DATABASE_URL in .env file');
  
  // For development, we'll continue without database
  console.log('⚠️  Continuing without database connection - some features may not work');
  db = null;
}

// Initialize connection
connectToDatabase().catch(console.error);

export { db };

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;

  constructor() {
    this.users = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const userID = Math.floor(Math.random() * 1000000); // Simple ID generation
    const user: User = { 
      ...insertUser,
      userID,
      isActive: true,
      isEmailVerified: false,
      isPhoneVerified: false,
      aadhaarNumber: null,
      isAadhaarVerified: false,
      panNumber: null,
      walletBalance: '0.00',
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLoginAt: null,
      profilePicture: null,
      dateOfBirth: null,
      gender: null,
      address: null,
      city: null,
      state: null,
      pinCode: null,
      country: 'India',
      loginAttempts: 0,
      accountLockTime: null,
      twoFactorEnabled: false,
      isAdmin: insertUser.isAdmin || false,
      lastName: insertUser.lastName || null
    };
    this.users.set(userID.toString(), user);
    return user;
  }
}

export const storage = new MemStorage();
