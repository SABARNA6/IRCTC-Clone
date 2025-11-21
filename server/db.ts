import dotenv from 'dotenv';
dotenv.config();

import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '../shared/schema';

// Database connection - ensure we pick up `DATABASE_URL` from .env
const connectionString = process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/trainticket';
const sql = postgres(connectionString);
export const db = drizzle(sql, { schema });

export type Database = typeof db;