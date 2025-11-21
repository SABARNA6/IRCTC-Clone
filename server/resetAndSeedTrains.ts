import { db } from './db';
import { 
  railwayZones, 
  stations, 
  routes, 
  trainTypes, 
  trains, 
  trainClasses, 
  trainCoaches, 
  trainSeats,
  trainSchedules,
  seatAvailability,
  fareRules
} from '../shared/schema';
import { sql } from 'drizzle-orm';

async function resetAndSeedTrains() {
  try {
    console.log('🗑️  Truncating all train-related tables...');

    // Truncate tables in reverse order of dependencies
    await db.execute(sql`TRUNCATE TABLE seat_availability CASCADE`);
    await db.execute(sql`TRUNCATE TABLE fare_rules CASCADE`);
    await db.execute(sql`TRUNCATE TABLE train_seats CASCADE`);
    await db.execute(sql`TRUNCATE TABLE train_coaches CASCADE`);
    await db.execute(sql`TRUNCATE TABLE train_schedules CASCADE`);
    await db.execute(sql`TRUNCATE TABLE trains CASCADE`);
    await db.execute(sql`TRUNCATE TABLE train_classes CASCADE`);
    await db.execute(sql`TRUNCATE TABLE train_types CASCADE`);
    await db.execute(sql`TRUNCATE TABLE routes CASCADE`);
    await db.execute(sql`TRUNCATE TABLE stations CASCADE`);
    await db.execute(sql`TRUNCATE TABLE railway_zones CASCADE`);

    console.log('✅ All train tables truncated successfully\n');

    console.log('🌱 Starting to seed fresh train data...\n');

    // 1. Insert Railway Zones
    console.log('Inserting railway zones...');
    const zones = await db.insert(railwayZones).values([
      { zoneCode: 'NR', zoneName: 'Northern Railway', headquarterCity: 'New Delhi' },
      { zoneCode: 'WR', zoneName: 'Western Railway', headquarterCity: 'Mumbai' },
      { zoneCode: 'SR', zoneName: 'Southern Railway', headquarterCity: 'Chennai' },
      { zoneCode: 'CR', zoneName: 'Central Railway', headquarterCity: 'Mumbai' },
      { zoneCode: 'ER', zoneName: 'Eastern Railway', headquarterCity: 'Kolkata' },
      { zoneCode: 'SER', zoneName: 'South Eastern Railway', headquarterCity: 'Kolkata' },
      { zoneCode: 'ECR', zoneName: 'East Central Railway', headquarterCity: 'Hajipur' },
      { zoneCode: 'NWR', zoneName: 'North Western Railway', headquarterCity: 'Jaipur' },
    ]).returning();
    console.log(`✓ Inserted ${zones.length} railway zones`);

    // 2. Insert Stations (more comprehensive list)
    console.log('Inserting stations...');
    const stationsData = await db.insert(stations).values([
      // Major Metro Stations
      { stationCode: 'NDLS', stationName: 'New Delhi', city: 'New Delhi', state: 'Delhi', zoneID: zones[0].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 16 },
      { stationCode: 'BCT', stationName: 'Mumbai Central', city: 'Mumbai', state: 'Maharashtra', zoneID: zones[1].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 9 },
      { stationCode: 'MAS', stationName: 'Chennai Central', city: 'Chennai', state: 'Tamil Nadu', zoneID: zones[2].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 12 },
      { stationCode: 'HWH', stationName: 'Howrah Junction', city: 'Kolkata', state: 'West Bengal', zoneID: zones[4].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 23 },
      { stationCode: 'CSMT', stationName: 'Chhatrapati Shivaji Maharaj Terminus', city: 'Mumbai', state: 'Maharashtra', zoneID: zones[3].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 18 },
      
      // Other Major Cities
      { stationCode: 'BNC', stationName: 'Bangalore City', city: 'Bangalore', state: 'Karnataka', zoneID: zones[2].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 10 },
      { stationCode: 'PUNE', stationName: 'Pune Junction', city: 'Pune', state: 'Maharashtra', zoneID: zones[3].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 6 },
      { stationCode: 'HYB', stationName: 'Hyderabad Deccan', city: 'Hyderabad', state: 'Telangana', zoneID: zones[2].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 8 },
      { stationCode: 'JP', stationName: 'Jaipur Junction', city: 'Jaipur', state: 'Rajasthan', zoneID: zones[7].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 6 },
      { stationCode: 'LKO', stationName: 'Lucknow Junction', city: 'Lucknow', state: 'Uttar Pradesh', zoneID: zones[0].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 8 },
      
      // Important Junction Stations
      { stationCode: 'AGC', stationName: 'Agra Cantonment', city: 'Agra', state: 'Uttar Pradesh', zoneID: zones[0].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 6 },
      { stationCode: 'VSKP', stationName: 'Visakhapatnam Junction', city: 'Visakhapatnam', state: 'Andhra Pradesh', zoneID: zones[4].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 7 },
      { stationCode: 'BBS', stationName: 'Bhubaneswar', city: 'Bhubaneswar', state: 'Odisha', zoneID: zones[4].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 6 },
      { stationCode: 'AMH', stationName: 'Ahmednagar', city: 'Ahmednagar', state: 'Maharashtra', zoneID: zones[3].zoneID, isMajorStation: false, hasCatering: true, hasRetiring: false, platformCount: 3 },
      { stationCode: 'SURAT', stationName: 'Surat', city: 'Surat', state: 'Gujarat', zoneID: zones[1].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 6 },
    ]).returning();
    console.log(`✓ Inserted ${stationsData.length} stations`);

    // 3. Insert Routes
    console.log('Inserting routes...');
    const routesData = await db.insert(routes).values([
      { routeCode: 'NDLS-BCT', sourceStationID: stationsData[0].stationID, destinationStationID: stationsData[1].stationID, distance: '1384.00' },
      { routeCode: 'NDLS-MAS', sourceStationID: stationsData[0].stationID, destinationStationID: stationsData[2].stationID, distance: '2180.00' },
      { routeCode: 'NDLS-HWH', sourceStationID: stationsData[0].stationID, destinationStationID: stationsData[3].stationID, distance: '1441.00' },
      { routeCode: 'BCT-MAS', sourceStationID: stationsData[1].stationID, destinationStationID: stationsData[2].stationID, distance: '1279.00' },
      { routeCode: 'MAS-BNC', sourceStationID: stationsData[2].stationID, destinationStationID: stationsData[5].stationID, distance: '362.00' },
      { routeCode: 'BCT-BNC', sourceStationID: stationsData[1].stationID, destinationStationID: stationsData[5].stationID, distance: '982.00' },
      { routeCode: 'NDLS-JP', sourceStationID: stationsData[0].stationID, destinationStationID: stationsData[8].stationID, distance: '308.00' },
      { routeCode: 'HWH-BBS', sourceStationID: stationsData[3].stationID, destinationStationID: stationsData[12].stationID, distance: '443.00' },
    ]).returning();
    console.log(`✓ Inserted ${routesData.length} routes`);

    // 4. Insert Train Types
    console.log('Inserting train types...');
    const trainTypesData = await db.insert(trainTypes).values([
      { typeCode: 'RAJ', typeName: 'Rajdhani Express', description: 'Premium long-distance AC trains connecting major cities', speedCategory: 'Superfast', reservationAdvanceDays: 120 },
      { typeCode: 'SHTB', typeName: 'Shatabdi Express', description: 'Premium day trains for inter-city travel', speedCategory: 'Superfast', reservationAdvanceDays: 120 },
      { typeCode: 'DUR', typeName: 'Duronto Express', description: 'Non-stop long-distance trains', speedCategory: 'Superfast', reservationAdvanceDays: 120 },
      { typeCode: 'VANDE', typeName: 'Vande Bharat Express', description: 'Semi-high speed AC chair car train', speedCategory: 'Superfast', reservationAdvanceDays: 120 },
      { typeCode: 'SF', typeName: 'Superfast', description: 'Fast trains with limited stops', speedCategory: 'Superfast', reservationAdvanceDays: 120 },
      { typeCode: 'EXP', typeName: 'Express', description: 'Regular express trains', speedCategory: 'Express', reservationAdvanceDays: 60 },
      { typeCode: 'PASS', typeName: 'Passenger', description: 'Local passenger trains', speedCategory: 'Passenger', reservationAdvanceDays: 15 },
    ]).returning();
    console.log(`✓ Inserted ${trainTypesData.length} train types`);

    // 5. Insert Trains
    console.log('Inserting trains...');
    const trainsData = await db.insert(trains).values([
      // Rajdhani Trains
      { 
        trainNumber: '12301', 
        trainName: 'Howrah Rajdhani Express', 
        trainTypeID: trainTypesData[0].typeID, 
        routeID: routesData[2].routeID,
        maxSpeed: 130,
        totalCoaches: 24,
        operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        introductionDate: '1969-03-03'
      },
      { 
        trainNumber: '12951', 
        trainName: 'Mumbai Rajdhani Express', 
        trainTypeID: trainTypesData[0].typeID, 
        routeID: routesData[0].routeID,
        maxSpeed: 140,
        totalCoaches: 26,
        operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
      },
      { 
        trainNumber: '12434', 
        trainName: 'Chennai Rajdhani Express', 
        trainTypeID: trainTypesData[0].typeID, 
        routeID: routesData[1].routeID,
        maxSpeed: 130,
        totalCoaches: 24,
        operatingDays: ['Monday', 'Wednesday', 'Saturday']
      },
      { 
        trainNumber: '12423', 
        trainName: 'Dibrugarh Rajdhani Express', 
        trainTypeID: trainTypesData[0].typeID, 
        routeID: routesData[2].routeID,
        maxSpeed: 130,
        totalCoaches: 22,
        operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
      },
      
      // Shatabdi Trains
      { 
        trainNumber: '12009', 
        trainName: 'Mumbai Shatabdi Express', 
        trainTypeID: trainTypesData[1].typeID, 
        routeID: routesData[0].routeID,
        maxSpeed: 140,
        totalCoaches: 18,
        operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
      },
      { 
        trainNumber: '12002', 
        trainName: 'New Delhi Shatabdi Express', 
        trainTypeID: trainTypesData[1].typeID, 
        routeID: routesData[0].routeID,
        maxSpeed: 150,
        totalCoaches: 16,
        operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
      },
      
      // Duronto Trains
      { 
        trainNumber: '12259', 
        trainName: 'Sealdah Duronto Express', 
        trainTypeID: trainTypesData[2].typeID, 
        routeID: routesData[2].routeID,
        maxSpeed: 130,
        totalCoaches: 20,
        operatingDays: ['Monday', 'Wednesday', 'Friday']
      },
      { 
        trainNumber: '12269', 
        trainName: 'Chennai Duronto Express', 
        trainTypeID: trainTypesData[2].typeID, 
        routeID: routesData[1].routeID,
        maxSpeed: 130,
        totalCoaches: 22,
        operatingDays: ['Tuesday', 'Thursday', 'Saturday']
      },
      
      // Vande Bharat
      { 
        trainNumber: '20001', 
        trainName: 'Vande Bharat Express', 
        trainTypeID: trainTypesData[3].typeID, 
        routeID: routesData[6].routeID,
        maxSpeed: 160,
        totalCoaches: 16,
        operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
      },
      { 
        trainNumber: '20503', 
        trainName: 'Secunderabad Vande Bharat', 
        trainTypeID: trainTypesData[3].typeID, 
        routeID: routesData[1].routeID,
        maxSpeed: 160,
        totalCoaches: 16,
        operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
      },
      
      // Superfast Express
      { 
        trainNumber: '12430', 
        trainName: 'Lucknow SF Express', 
        trainTypeID: trainTypesData[4].typeID, 
        routeID: routesData[4].routeID,
        maxSpeed: 110,
        totalCoaches: 20,
        operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
      },
      { 
        trainNumber: '12615', 
        trainName: 'Grand Trunk Express', 
        trainTypeID: trainTypesData[4].typeID, 
        routeID: routesData[1].routeID,
        maxSpeed: 110,
        totalCoaches: 22,
        operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
      },
      { 
        trainNumber: '12138', 
        trainName: 'Punjab Mail', 
        trainTypeID: trainTypesData[4].typeID, 
        routeID: routesData[0].routeID,
        maxSpeed: 110,
        totalCoaches: 20,
        operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
      },
    ]).returning();
    console.log(`✓ Inserted ${trainsData.length} trains`);

    // 6. Insert Train Classes
    console.log('Inserting train classes...');
    const trainClassesData = await db.insert(trainClasses).values([
      { classCode: '1A', className: 'First AC', description: 'AC First Class with cabins', isAC: true, hasBerth: true, seatsPerCoach: 18, displayOrder: 1 },
      { classCode: '2A', className: 'Second AC', description: 'AC 2-Tier', isAC: true, hasBerth: true, seatsPerCoach: 46, displayOrder: 2 },
      { classCode: '3A', className: 'Third AC', description: 'AC 3-Tier', isAC: true, hasBerth: true, seatsPerCoach: 64, displayOrder: 3 },
      { classCode: 'SL', className: 'Sleeper Class', description: 'Non-AC Sleeper', isAC: false, hasBerth: true, seatsPerCoach: 72, displayOrder: 4 },
      { classCode: 'CC', className: 'AC Chair Car', description: 'AC Seating', isAC: true, hasBerth: false, seatsPerCoach: 78, displayOrder: 5 },
      { classCode: '2S', className: 'Second Seating', description: 'Non-AC Seating', isAC: false, hasBerth: false, seatsPerCoach: 108, displayOrder: 6 },
      { classCode: 'EC', className: 'Executive Chair Car', description: 'Premium AC Seating', isAC: true, hasBerth: false, seatsPerCoach: 56, displayOrder: 0 },
    ]).returning();
    console.log(`✓ Inserted ${trainClassesData.length} train classes`);

    // 7. Insert Train Coaches
    console.log('Inserting train coaches...');
    const allCoaches = [];
    
    // Helper to create coach configuration
    const createCoaches = (trainID: number, trainName: string, config: any[]) => {
      let position = 1;
      const coaches = [];
      for (const c of config) {
        const classData = trainClassesData.find(tc => tc.classCode === c.classCode);
        if (classData) {
          for (let i = 0; i < c.count; i++) {
            coaches.push({
              trainID,
              classID: classData.classID,
              coachPosition: position++,
              coachDesignation: `${c.prefix}${i + 1}`,
              seatCapacity: classData.seatsPerCoach
            });
          }
        }
      }
      return coaches;
    };

    // Rajdhani configuration (1A + 2A + 3A + SL)
    allCoaches.push(...createCoaches(trainsData[0].trainID, 'Howrah Rajdhani', [
      { classCode: '1A', count: 3, prefix: 'H' },
      { classCode: '2A', count: 8, prefix: 'A' },
      { classCode: '3A', count: 10, prefix: 'B' },
      { classCode: 'SL', count: 3, prefix: 'S' },
    ]));

    allCoaches.push(...createCoaches(trainsData[1].trainID, 'Mumbai Rajdhani', [
      { classCode: '1A', count: 3, prefix: 'H' },
      { classCode: '2A', count: 9, prefix: 'A' },
      { classCode: '3A', count: 11, prefix: 'B' },
      { classCode: 'SL', count: 3, prefix: 'S' },
    ]));

    allCoaches.push(...createCoaches(trainsData[2].trainID, 'Chennai Rajdhani', [
      { classCode: '1A', count: 3, prefix: 'H' },
      { classCode: '2A', count: 8, prefix: 'A' },
      { classCode: '3A', count: 10, prefix: 'B' },
      { classCode: 'SL', count: 3, prefix: 'S' },
    ]));

    allCoaches.push(...createCoaches(trainsData[3].trainID, 'Dibrugarh Rajdhani', [
      { classCode: '1A', count: 2, prefix: 'H' },
      { classCode: '2A', count: 7, prefix: 'A' },
      { classCode: '3A', count: 10, prefix: 'B' },
      { classCode: 'SL', count: 3, prefix: 'S' },
    ]));

    // Shatabdi configuration (EC + CC + 2S)
    allCoaches.push(...createCoaches(trainsData[4].trainID, 'Mumbai Shatabdi', [
      { classCode: 'EC', count: 6, prefix: 'E' },
      { classCode: 'CC', count: 10, prefix: 'C' },
      { classCode: '2S', count: 2, prefix: 'D' },
    ]));

    allCoaches.push(...createCoaches(trainsData[5].trainID, 'New Delhi Shatabdi', [
      { classCode: 'EC', count: 5, prefix: 'E' },
      { classCode: 'CC', count: 9, prefix: 'C' },
      { classCode: '2S', count: 2, prefix: 'D' },
    ]));

    // Duronto configuration (2A + 3A + SL)
    allCoaches.push(...createCoaches(trainsData[6].trainID, 'Sealdah Duronto', [
      { classCode: '2A', count: 4, prefix: 'A' },
      { classCode: '3A', count: 8, prefix: 'B' },
      { classCode: 'SL', count: 8, prefix: 'S' },
    ]));

    allCoaches.push(...createCoaches(trainsData[7].trainID, 'Chennai Duronto', [
      { classCode: '2A', count: 5, prefix: 'A' },
      { classCode: '3A', count: 9, prefix: 'B' },
      { classCode: 'SL', count: 8, prefix: 'S' },
    ]));

    // Vande Bharat configuration (EC + CC + 2S)
    allCoaches.push(...createCoaches(trainsData[8].trainID, 'Vande Bharat', [
      { classCode: 'EC', count: 4, prefix: 'E' },
      { classCode: 'CC', count: 10, prefix: 'C' },
      { classCode: '2S', count: 2, prefix: 'D' },
    ]));

    allCoaches.push(...createCoaches(trainsData[9].trainID, 'Secunderabad Vande Bharat', [
      { classCode: 'EC', count: 4, prefix: 'E' },
      { classCode: 'CC', count: 10, prefix: 'C' },
      { classCode: '2S', count: 2, prefix: 'D' },
    ]));

    // Superfast configuration (2A + 3A + SL + 2S)
    allCoaches.push(...createCoaches(trainsData[10].trainID, 'Lucknow SF Express', [
      { classCode: '2A', count: 3, prefix: 'A' },
      { classCode: '3A', count: 7, prefix: 'B' },
      { classCode: 'SL', count: 8, prefix: 'S' },
      { classCode: '2S', count: 2, prefix: 'D' },
    ]));

    allCoaches.push(...createCoaches(trainsData[11].trainID, 'Grand Trunk Express', [
      { classCode: '2A', count: 3, prefix: 'A' },
      { classCode: '3A', count: 8, prefix: 'B' },
      { classCode: 'SL', count: 9, prefix: 'S' },
      { classCode: '2S', count: 2, prefix: 'D' },
    ]));

    allCoaches.push(...createCoaches(trainsData[12].trainID, 'Punjab Mail', [
      { classCode: '2A', count: 2, prefix: 'A' },
      { classCode: '3A', count: 7, prefix: 'B' },
      { classCode: 'SL', count: 9, prefix: 'S' },
      { classCode: '2S', count: 2, prefix: 'D' },
    ]));

    const insertedCoaches = await db.insert(trainCoaches).values(allCoaches).returning();
    console.log(`✓ Inserted ${insertedCoaches.length} train coaches`);

    // 8. Insert Train Seats
    console.log('Inserting train seats (this may take a moment)...');
    let totalSeats = 0;
    const BATCH_SIZE = 500;

    for (const coach of insertedCoaches) {
      const seats = [];
      const classInfo = trainClassesData.find(c => c.classID === coach.classID);
      
      if (!classInfo) continue;

      if (classInfo.hasBerth) {
        // For berth classes
        if (classInfo.classCode === '1A') {
          // 1A: 18 seats (4-berth cabins)
          for (let i = 1; i <= 18; i++) {
            const compartment = Math.ceil(i / 4);
            const seatType = i % 4 === 1 ? 'Lower' : i % 4 === 2 ? 'Upper' : i % 4 === 3 ? 'Lower' : 'Upper';
            seats.push({
              coachID: coach.coachID,
              seatNumber: `${compartment}${String.fromCharCode(65 + (i - 1) % 4)}`,
              seatType,
              isWindowSeat: i % 4 === 1 || i % 4 === 2
            });
          }
        } else if (classInfo.classCode === '2A') {
          // 2A: 46 seats
          for (let i = 1; i <= 46; i++) {
            const pos = i % 6 || 6;
            const seatType = pos === 1 ? 'Lower' : pos === 2 ? 'Upper' : 
                           pos === 3 ? 'Lower' : pos === 4 ? 'Upper' :
                           pos === 5 ? 'Side_Lower' : 'Side_Upper';
            seats.push({
              coachID: coach.coachID,
              seatNumber: `${i}`,
              seatType,
              isWindowSeat: pos === 1 || pos === 2 || pos === 5 || pos === 6
            });
          }
        } else if (classInfo.classCode === '3A' || classInfo.classCode === 'SL') {
          // 3A/SL: 64/72 seats
          for (let i = 1; i <= coach.seatCapacity; i++) {
            const pos = i % 8 || 8;
            const seatType = pos === 1 ? 'Lower' : pos === 2 ? 'Middle' : pos === 3 ? 'Upper' :
                           pos === 4 ? 'Lower' : pos === 5 ? 'Middle' : pos === 6 ? 'Upper' :
                           pos === 7 ? 'Side_Lower' : 'Side_Upper';
            seats.push({
              coachID: coach.coachID,
              seatNumber: `${i}`,
              seatType,
              isWindowSeat: pos === 1 || pos === 3 || pos === 7 || pos === 8
            });
          }
        }
      } else {
        // For seating classes (CC, EC, 2S)
        for (let i = 1; i <= coach.seatCapacity; i++) {
          seats.push({
            coachID: coach.coachID,
            seatNumber: `${i}`,
            seatType: 'Seating',
            isWindowSeat: i % 4 === 1 || i % 4 === 0
          });
        }
      }

      // Insert seats in batches
      for (let i = 0; i < seats.length; i += BATCH_SIZE) {
        const batch = seats.slice(i, i + BATCH_SIZE);
        await db.insert(trainSeats).values(batch);
        totalSeats += batch.length;
      }
    }
    console.log(`✓ Inserted ${totalSeats} train seats`);

    // 9. Insert Train Schedules
    console.log('Inserting train schedules...');
    const schedules = [
      // 12301: NDLS to HWH (Howrah Rajdhani)
      { trainID: trainsData[0].trainID, stationID: stationsData[0].stationID, stopSequence: 1, arrivalTime: null, departureTime: '16:55:00', haltTime: 0, distance: '0', platform: '16', dayOfJourney: 1 },
      { trainID: trainsData[0].trainID, stationID: stationsData[10].stationID, stopSequence: 2, arrivalTime: '19:35:00', departureTime: '19:40:00', haltTime: 5, distance: '188', platform: '3', dayOfJourney: 1 },
      { trainID: trainsData[0].trainID, stationID: stationsData[9].stationID, stopSequence: 3, arrivalTime: '23:00:00', departureTime: '23:05:00', haltTime: 5, distance: '428', platform: '4', dayOfJourney: 1 },
      { trainID: trainsData[0].trainID, stationID: stationsData[3].stationID, stopSequence: 4, arrivalTime: '10:05:00', departureTime: null, haltTime: 0, distance: '1441', platform: '9', dayOfJourney: 2 },
      
      // 12951: NDLS to BCT (Mumbai Rajdhani)
      { trainID: trainsData[1].trainID, stationID: stationsData[0].stationID, stopSequence: 1, arrivalTime: null, departureTime: '16:30:00', haltTime: 0, distance: '0', platform: '10', dayOfJourney: 1 },
      { trainID: trainsData[1].trainID, stationID: stationsData[8].stationID, stopSequence: 2, arrivalTime: '20:45:00', departureTime: '20:50:00', haltTime: 5, distance: '308', platform: '2', dayOfJourney: 1 },
      { trainID: trainsData[1].trainID, stationID: stationsData[1].stationID, stopSequence: 3, arrivalTime: '08:35:00', departureTime: null, haltTime: 0, distance: '1384', platform: '7', dayOfJourney: 2 },
      
      // 12434: NDLS to MAS (Chennai Rajdhani)
      { trainID: trainsData[2].trainID, stationID: stationsData[0].stationID, stopSequence: 1, arrivalTime: null, departureTime: '15:50:00', haltTime: 0, distance: '0', platform: '12', dayOfJourney: 1 },
      { trainID: trainsData[2].trainID, stationID: stationsData[7].stationID, stopSequence: 2, arrivalTime: '06:30:00', departureTime: '06:40:00', haltTime: 10, distance: '1586', platform: '5', dayOfJourney: 2 },
      { trainID: trainsData[2].trainID, stationID: stationsData[2].stationID, stopSequence: 3, arrivalTime: '11:30:00', departureTime: null, haltTime: 0, distance: '2180', platform: '3', dayOfJourney: 2 },
      
      // 12423: NDLS to Dibrugarh (Dibrugarh Rajdhani)
      { trainID: trainsData[3].trainID, stationID: stationsData[0].stationID, stopSequence: 1, arrivalTime: null, departureTime: '11:00:00', haltTime: 0, distance: '0', platform: '13', dayOfJourney: 1 },
      { trainID: trainsData[3].trainID, stationID: stationsData[9].stationID, stopSequence: 2, arrivalTime: '14:20:00', departureTime: '14:25:00', haltTime: 5, distance: '428', platform: '5', dayOfJourney: 1 },
      { trainID: trainsData[3].trainID, stationID: stationsData[3].stationID, stopSequence: 3, arrivalTime: '05:15:00', departureTime: null, haltTime: 0, distance: '1441', platform: '8', dayOfJourney: 2 },
      
      // 12009: Mumbai Shatabdi
      { trainID: trainsData[4].trainID, stationID: stationsData[0].stationID, stopSequence: 1, arrivalTime: null, departureTime: '06:00:00', haltTime: 0, distance: '0', platform: '8', dayOfJourney: 1 },
      { trainID: trainsData[4].trainID, stationID: stationsData[8].stationID, stopSequence: 2, arrivalTime: '08:30:00', departureTime: '08:35:00', haltTime: 5, distance: '308', platform: '1', dayOfJourney: 1 },
      { trainID: trainsData[4].trainID, stationID: stationsData[1].stationID, stopSequence: 3, arrivalTime: '14:35:00', departureTime: null, haltTime: 0, distance: '1384', platform: '5', dayOfJourney: 1 },
      
      // 12002: New Delhi Shatabdi
      { trainID: trainsData[5].trainID, stationID: stationsData[0].stationID, stopSequence: 1, arrivalTime: null, departureTime: '17:20:00', haltTime: 0, distance: '0', platform: '9', dayOfJourney: 1 },
      { trainID: trainsData[5].trainID, stationID: stationsData[1].stationID, stopSequence: 2, arrivalTime: '00:45:00', departureTime: null, haltTime: 0, distance: '1384', platform: '4', dayOfJourney: 2 },
      
      // 12259: Sealdah Duronto (NDLS to HWH)
      { trainID: trainsData[6].trainID, stationID: stationsData[0].stationID, stopSequence: 1, arrivalTime: null, departureTime: '22:10:00', haltTime: 0, distance: '0', platform: '15', dayOfJourney: 1 },
      { trainID: trainsData[6].trainID, stationID: stationsData[3].stationID, stopSequence: 2, arrivalTime: '07:30:00', departureTime: null, haltTime: 0, distance: '1441', platform: '6', dayOfJourney: 2 },
      
      // 12269: Chennai Duronto (NDLS to MAS)
      { trainID: trainsData[7].trainID, stationID: stationsData[0].stationID, stopSequence: 1, arrivalTime: null, departureTime: '23:00:00', haltTime: 0, distance: '0', platform: '11', dayOfJourney: 1 },
      { trainID: trainsData[7].trainID, stationID: stationsData[2].stationID, stopSequence: 2, arrivalTime: '06:00:00', departureTime: null, haltTime: 0, distance: '2180', platform: '2', dayOfJourney: 2 },
      
      // 20001: Vande Bharat NDLS to JP
      { trainID: trainsData[8].trainID, stationID: stationsData[0].stationID, stopSequence: 1, arrivalTime: null, departureTime: '06:00:00', haltTime: 0, distance: '0', platform: '14', dayOfJourney: 1 },
      { trainID: trainsData[8].trainID, stationID: stationsData[8].stationID, stopSequence: 2, arrivalTime: '09:30:00', departureTime: null, haltTime: 0, distance: '308', platform: '1', dayOfJourney: 1 },
      
      // 20503: Secunderabad Vande Bharat (NDLS to HYB)
      { trainID: trainsData[9].trainID, stationID: stationsData[0].stationID, stopSequence: 1, arrivalTime: null, departureTime: '08:00:00', haltTime: 0, distance: '0', platform: '7', dayOfJourney: 1 },
      { trainID: trainsData[9].trainID, stationID: stationsData[7].stationID, stopSequence: 2, arrivalTime: '17:30:00', departureTime: null, haltTime: 0, distance: '1586', platform: '3', dayOfJourney: 1 },
      
      // 12430: Lucknow SF Express (NDLS to LKO)
      { trainID: trainsData[10].trainID, stationID: stationsData[0].stationID, stopSequence: 1, arrivalTime: null, departureTime: '22:25:00', haltTime: 0, distance: '0', platform: '5', dayOfJourney: 1 },
      { trainID: trainsData[10].trainID, stationID: stationsData[10].stationID, stopSequence: 2, arrivalTime: '01:00:00', departureTime: '01:05:00', haltTime: 5, distance: '188', platform: '2', dayOfJourney: 2 },
      { trainID: trainsData[10].trainID, stationID: stationsData[9].stationID, stopSequence: 3, arrivalTime: '06:20:00', departureTime: null, haltTime: 0, distance: '428', platform: '3', dayOfJourney: 2 },
      
      // 12615: Grand Trunk Express (NDLS to MAS)
      { trainID: trainsData[11].trainID, stationID: stationsData[0].stationID, stopSequence: 1, arrivalTime: null, departureTime: '19:15:00', haltTime: 0, distance: '0', platform: '6', dayOfJourney: 1 },
      { trainID: trainsData[11].trainID, stationID: stationsData[10].stationID, stopSequence: 2, arrivalTime: '22:10:00', departureTime: '22:15:00', haltTime: 5, distance: '188', platform: '4', dayOfJourney: 1 },
      { trainID: trainsData[11].trainID, stationID: stationsData[7].stationID, stopSequence: 3, arrivalTime: '11:25:00', departureTime: '11:35:00', haltTime: 10, distance: '1586', platform: '6', dayOfJourney: 2 },
      { trainID: trainsData[11].trainID, stationID: stationsData[2].stationID, stopSequence: 4, arrivalTime: '17:10:00', departureTime: null, haltTime: 0, distance: '2180', platform: '4', dayOfJourney: 2 },
      
      // 12138: Punjab Mail (NDLS to BCT)
      { trainID: trainsData[12].trainID, stationID: stationsData[0].stationID, stopSequence: 1, arrivalTime: null, departureTime: '18:30:00', haltTime: 0, distance: '0', platform: '4', dayOfJourney: 1 },
      { trainID: trainsData[12].trainID, stationID: stationsData[8].stationID, stopSequence: 2, arrivalTime: '22:40:00', departureTime: '22:45:00', haltTime: 5, distance: '308', platform: '3', dayOfJourney: 1 },
      { trainID: trainsData[12].trainID, stationID: stationsData[1].stationID, stopSequence: 3, arrivalTime: '11:15:00', departureTime: null, haltTime: 0, distance: '1384', platform: '6', dayOfJourney: 2 },
    ];
    
    const insertedSchedules = await db.insert(trainSchedules).values(schedules).returning();
    console.log(`✓ Inserted ${insertedSchedules.length} train schedules`);

    console.log('\n✅ Successfully reset and seeded all train data!');
    console.log('\n📊 Summary:');
    console.log(`- Railway Zones: ${zones.length}`);
    console.log(`- Stations: ${stationsData.length}`);
    console.log(`- Routes: ${routesData.length}`);
    console.log(`- Train Types: ${trainTypesData.length}`);
    console.log(`- Trains: ${trainsData.length}`);
    console.log(`- Train Classes: ${trainClassesData.length}`);
    console.log(`- Train Coaches: ${insertedCoaches.length}`);
    console.log(`- Train Seats: ${totalSeats}`);
    console.log(`- Train Schedules: ${insertedSchedules.length}`);

  } catch (error) {
    console.error('❌ Error resetting and seeding train data:', error);
    throw error;
  }
}

// Run the reset and seed function
resetAndSeedTrains()
  .then(() => {
    console.log('\n✅ Reset and seed completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Reset and seed failed:', error);
    process.exit(1);
  });
