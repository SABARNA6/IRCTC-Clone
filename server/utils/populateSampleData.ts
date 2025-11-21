import bcrypt from 'bcrypt';
import { db } from '../storage';

async function waitForDbReady(timeoutMs = 5000) {
  const start = Date.now();
  while ((db as any) == null) {
    if (Date.now() - start > timeoutMs) return false;
    await new Promise((r) => setTimeout(r, 200));
  }
  return true;
}

export async function populateSampleData(): Promise<void> {
  try {
    console.log('🌱 populateSampleData: checking for existing data...');

    // dynamic import of schema (try project root ./shared/schema)
    let schemaModule: any = null;
    try {
      schemaModule = await import('../../shared/schema'); // <- project-root shared/schema.ts
    } catch {
      console.warn('populateSampleData: schema module not found at ../../shared/schema — skipping population.');
      return;
    }
    if (!schemaModule) return;
    
    const { users, stations, railwayZones, routes, trains, trainClasses, trainCoaches, trainSeats, bookings } = await import('../../shared/schema');

    // Wait for the storage layer to have initialized the DB connection
    const dbReady = await waitForDbReady(5000);
    if (!dbReady || !(db as any).select) {
      console.warn('populateSampleData: database client not ready - skipping population.');
      return;
    }

    // If trains exist, assume DB already has data
    const existing = await db.select().from(trains).limit(1);
    if (existing.length > 0) {
      console.log('✅ populateSampleData: data exists, skipping population.');
      return;
    }

    console.log('🌱 populateSampleData: inserting sample data...');

    const insertedZones = await db
      .insert(railwayZones)
      .values([
        { zoneName: 'Northern Railway', zoneCode: 'NR', headquarterCity: 'New Delhi', isActive: true },
        { zoneName: 'Western Railway', zoneCode: 'WR', headquarterCity: 'Mumbai', isActive: true }
      ])
      .returning();

    const insertedClasses = await db
      .insert(trainClasses)
      .values([
        { className: 'First AC', classCode: '1A', description: 'First AC', isAC: true, hasBerth: true, seatsPerCoach: 18, displayOrder: 1 },
        { className: 'Sleeper', classCode: 'SL', description: 'Sleeper', isAC: false, hasBerth: true, seatsPerCoach: 72, displayOrder: 2 }
      ])
      .returning();

    const insertedStations = await db
      .insert(stations)
      .values([
        {
          stationCode: 'NDLS',
          stationName: 'NEW DELHI',
          city: 'New Delhi',
          state: 'Delhi',
          zoneID: insertedZones[0]?.zoneID || null,
          latitude: 28.6435,
          longitude: 77.2100,
          platformCount: 16,
          isActive: true
        },
        {
          stationCode: 'HWH',
          stationName: 'HOWRAH JN',
          city: 'Kolkata',
          state: 'West Bengal',
          zoneID: insertedZones[0]?.zoneID || null,
          latitude: 22.5822,
          longitude: 88.3378,
          platformCount: 23,
          isActive: true
        },
        {
          stationCode: 'BCT',
          stationName: 'MUMBAI CENTRAL',
          city: 'Mumbai',
          state: 'Maharashtra',
          zoneID: insertedZones[1]?.zoneID || null,
          latitude: 18.9690,
          longitude: 72.8205,
          platformCount: 9,
          isActive: true
        }
      ])
      .returning();

    const insertedRoutes = await db
      .insert(routes)
      .values([
        {
          sourceStationID: insertedStations[0]?.stationID || 0,
          destinationStationID: insertedStations[1]?.stationID || 0,
          distance: 1457,
          isActive: true
        }
      ])
      .returning();

    const insertedTrains = await db
      .insert(trains)
      .values([
        {
          trainNumber: '12301',
          trainName: 'HOWRAH RAJDHANI',
          routeID: insertedRoutes[0]?.routeID || 0,
          maxSpeed: 130,
          totalCoaches: 20,
          operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
          isActive: true
        }
      ])
      .returning();

    const insertedCoaches = await db
      .insert(trainCoaches)
      .values([
        {
          trainID: insertedTrains[0]?.trainID || 0,
          classID: insertedClasses[0]?.classID || 1,
          coachPosition: 1,
          coachDesignation: 'A1',
          seatCapacity: 18,
          isActive: true
        }
      ])
      .returning();

    const pwdHash = await bcrypt.hash('password123', 10);
    const salt = 'salt123'; // In real app, generate proper salt
    const insertedUsers = await db
      .insert(users)
      .values([
        {
          username: 'admin',
          email: 'admin@example.com',
          passwordHash: pwdHash,
          salt: salt,
          phoneNumber: '9999999999',
          firstName: 'Admin',
          lastName: 'User',
          isActive: true,
          isEmailVerified: true
        }
      ])
      .returning();

    // Create one sample booking if bookings table exists
    try {
      if (bookings) {
        await db.insert(bookings).values([
          {
            pnrNumber: 'ABC1234567',
            userID: insertedUsers[0]?.userID || null,
            trainID: insertedTrains[0]?.trainID || null,
            classID: insertedCoaches[0]?.coachID || null,
            sourceStationID: insertedStations[0]?.stationID || null,
            destinationStationID: insertedStations[1]?.stationID || null,
            journeyDate: new Date().toISOString().split('T')[0],
            bookingStatus: 'Confirmed',
            totalPassengers: 1,
            totalAmount: 2500,
            paymentStatus: 'Completed',
            bookingChannel: 'Website'
          }
        ]);
      }
    } catch (err) {
      console.warn('populateSampleData: bookings insert skipped or failed:', (err as Error).message);
    }

    console.log('🎉 populateSampleData: completed.');
  } catch (err) {
    console.warn('populateSampleData: failed:', (err as Error).message || err);
  }
}