**TrainTicketConnect — Data Model & DB Schema**

Version: 0.1
Date: 2025-11-14

This document describes the canonical data model, table definitions, relationships, example Drizzle TypeScript schema snippets, and notes for seeding and indexing.

1. Overview
The core domain entities are: Users, Stations, Trains, Routes, Schedules, Fares, Bookings, and Audit logs. The model favors normalized tables for transactional correctness and some JSON columns for flexible metadata.

2. Tables and fields (proposed)

users
- id: UUID (PK)
- name: varchar
- email: varchar (unique)
- password_hash: varchar
- phone: varchar (nullable)
- role: enum('user','admin') default 'user'
- is_verified: boolean default false
- created_at: timestamptz default now()

stations
- id: uuid (PK)
- code: varchar (unique) -- short station code
- name: varchar
- city: varchar
- state: varchar
- created_at: timestamptz default now()

trains
- id: uuid (PK)
- code: varchar (unique)
- name: varchar
- capacity: int (total seats, optional if seat_map used)
- metadata_json: jsonb (amenities, notes)
- created_at: timestamptz default now()

routes
- id: uuid (PK)
- origin_station_id: uuid (FK -> stations.id)
- destination_station_id: uuid (FK -> stations.id)
- distance_km: numeric
- created_at: timestamptz default now()

schedules
- id: uuid (PK)
- train_id: uuid (FK -> trains.id)
- route_id: uuid (FK -> routes.id)
- date: date
- departure_time: timestamptz
- arrival_time: timestamptz
- duration_minutes: int
- seat_map_json: jsonb (optional, per-seat layout and availability)
- created_at: timestamptz default now()

fares
- id: uuid (PK)
- schedule_id: uuid (FK -> schedules.id)
- class: varchar (e.g., '1A', '2A', '3A', 'SL')
- price: numeric(10,2)
- seats_available: int
- created_at: timestamptz default now()

bookings
- id: uuid (PK)
- user_id: uuid (FK -> users.id)
- schedule_id: uuid (FK -> schedules.id)
- seats_json: jsonb (list of seat numbers or class-level count)
- fare_total: numeric(10,2)
- status: enum('pending','paid','cancelled','refunded') default 'pending'
- payment_id: varchar (provider id)
- hold_expires_at: timestamptz (nullable)
- created_at: timestamptz default now()
- cancelled_at: timestamptz (nullable)

audit_logs
- id: uuid (PK)
- actor_id: uuid (nullable)
- action: varchar
- details_json: jsonb
- created_at: timestamptz default now()

seat_reservations (optional, stronger constraint)
- id: uuid (PK)
- booking_id: uuid (FK -> bookings.id)
- schedule_id: uuid (FK -> schedules.id)
- seat_number: varchar
- created_at: timestamptz default now()

3. Indexing recommendations
- users.email (unique)
- stations.code (unique)
- schedules(date, route_id, departure_time) for search performance
- fares(schedule_id, class)
- bookings(user_id, created_at)
- seat_reservations(schedule_id, seat_number) unique constraint to avoid double-booking

4. Drizzle (TypeScript) schema snippets
Below are example Drizzle table definitions to place in `shared/schema.ts`. Adapt types to the project's style and existing Drizzle setup.

// Example (simplified) Drizzle snippet
/*
import { pgTable, uuid, text, varchar, integer, timestamp, boolean, jsonb, numeric } from 'drizzle-orm/pg-core'

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  password_hash: text('password_hash').notNull(),
  phone: text('phone'),
  role: text('role').notNull().default('user'),
  is_verified: boolean('is_verified').notNull().default(false),
  created_at: timestamp('created_at').defaultNow().notNull(),
})
*/

5. Transaction patterns for bookings
- Create booking hold in a transaction:
  1. Start transaction
  2. Check `fares.seats_available` or seat_reservations for specific seats
  3. Insert booking with `status='pending'` and optional `hold_expires_at`
  4. Insert seat_reservations rows (if per-seat)
  5. Decrement `fares.seats_available` (or keep as soft reserve until confirmation)
  6. Commit

- Finalization (on payment): update booking `status='paid'` and mark seat_reservations permanent.
- Rollback or expiration: delete seat_reservations and set booking `status='cancelled'`.

6. Example SQL `CREATE TABLE` (Postgres)
-- Users (simplified)
--
/*
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  phone text,
  role text NOT NULL DEFAULT 'user',
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
*/

7. Example seed data (JSON)
- `server/seed.ts` can insert sample stations, trains, routes, schedules and fares using the above shapes. Keep amounts small and realistic for development.

8. ERD and diagrams
- Generate an ERD (tools: dbdiagram.io, draw.io, or `pg_modeler`). Place `.svg` or `.png` into `diagrams/erd.svg`.

9. Notes & decisions
- Use JSON columns (jsonb) for metadata and seat_map to allow flexible UI-driven seat maps. However, avoid storing authoritative availability primarily only in JSON for transactional seat allocation—use normalized tables (fares / seat_reservations) to make booking atomic.
- Keep important business logic in server-side services (e.g., `server/services/bookingService.ts`) and keep DB schema the source of truth for availability.

10. Next steps
- Convert the above model into a `shared/schema.ts` Drizzle schema and run `npm run db:generate` / `npm run db:migrate`.
- Create example ERD and add it to `diagrams/`.

End of Data Model Document
