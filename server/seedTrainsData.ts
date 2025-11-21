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
  trainSchedules 
} from '../shared/schema';

async function seedTrainsData() {
  try {
    console.log('Starting to seed trains data...');

    // 1. Insert Railway Zones
    console.log('Inserting railway zones...');
    const zones = await db.insert(railwayZones).values([
      { zoneCode: 'NR', zoneName: 'Northern Railway', headquarterCity: 'New Delhi' },
      { zoneCode: 'WR', zoneName: 'Western Railway', headquarterCity: 'Mumbai' },
      { zoneCode: 'SR', zoneName: 'Southern Railway', headquarterCity: 'Chennai' },
      { zoneCode: 'CR', zoneName: 'Central Railway', headquarterCity: 'Mumbai' },
      { zoneCode: 'ER', zoneName: 'Eastern Railway', headquarterCity: 'Kolkata' },
    ]).returning();
    console.log(`✓ Inserted ${zones.length} railway zones`);

    // 2. Insert Stations
    console.log('Inserting stations...');
    const stationsData = await db.insert(stations).values([
      { stationCode: 'NDLS', stationName: 'New Delhi', city: 'New Delhi', state: 'Delhi', zoneID: zones[0].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 16 },
      { stationCode: 'BCT', stationName: 'Mumbai Central', city: 'Mumbai', state: 'Maharashtra', zoneID: zones[1].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 9 },
      { stationCode: 'MAS', stationName: 'Chennai Central', city: 'Chennai', state: 'Tamil Nadu', zoneID: zones[2].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 12 },
      { stationCode: 'HWH', stationName: 'Howrah Junction', city: 'Kolkata', state: 'West Bengal', zoneID: zones[4].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 23 },
      { stationCode: 'CSMT', stationName: 'Chhatrapati Shivaji Maharaj Terminus', city: 'Mumbai', state: 'Maharashtra', zoneID: zones[3].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 18 },
      { stationCode: 'BNC', stationName: 'Bangalore City', city: 'Bangalore', state: 'Karnataka', zoneID: zones[2].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 10 },
      { stationCode: 'PUNE', stationName: 'Pune Junction', city: 'Pune', state: 'Maharashtra', zoneID: zones[3].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 6 },
      { stationCode: 'JP', stationName: 'Jaipur Junction', city: 'Jaipur', state: 'Rajasthan', zoneID: zones[0].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 6 },
      { stationCode: 'LKO', stationName: 'Lucknow Junction', city: 'Lucknow', state: 'Uttar Pradesh', zoneID: zones[0].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 8 },
      { stationCode: 'AGC', stationName: 'Agra Cantonment', city: 'Agra', state: 'Uttar Pradesh', zoneID: zones[0].zoneID, isMajorStation: true, hasCatering: true, hasRetiring: false, platformCount: 6 },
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
    ]).returning();
    console.log(`✓ Inserted ${routesData.length} routes`);

    // 4. Insert Train Types
    console.log('Inserting train types...');
    const trainTypesData = await db.insert(trainTypes).values([
      { typeCode: 'RAJ', typeName: 'Rajdhani Express', description: 'Premium long-distance AC trains', speedCategory: 'Superfast', reservationAdvanceDays: 120 },
      { typeCode: 'SHTB', typeName: 'Shatabdi Express', description: 'Premium day trains', speedCategory: 'Superfast', reservationAdvanceDays: 120 },
      { typeCode: 'DUR', typeName: 'Duronto Express', description: 'Non-stop long-distance trains', speedCategory: 'Superfast', reservationAdvanceDays: 120 },
      { typeCode: 'SF', typeName: 'Superfast', description: 'Fast trains with limited stops', speedCategory: 'Superfast', reservationAdvanceDays: 120 },
      { typeCode: 'EXP', typeName: 'Express', description: 'Regular express trains', speedCategory: 'Express', reservationAdvanceDays: 60 },
    ]).returning();
    console.log(`✓ Inserted ${trainTypesData.length} train types`);

    // 5. Insert Trains
    console.log('Inserting trains...');
    const trainsData = await db.insert(trains).values([
      { 
        trainNumber: '12301', 
        trainName: 'Howrah Rajdhani Express', 
        trainTypeID: trainTypesData[0].typeID, 
        routeID: routesData[2].routeID,
        maxSpeed: 130,
        totalCoaches: 18,
        operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        introductionDate: '1969-03-03'
      },
      { 
        trainNumber: '12951', 
        trainName: 'Mumbai Rajdhani Express', 
        trainTypeID: trainTypesData[0].typeID, 
        routeID: routesData[0].routeID,
        maxSpeed: 140,
        totalCoaches: 20,
        operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
      },
      { 
        trainNumber: '12434', 
        trainName: 'Chennai Rajdhani Express', 
        trainTypeID: trainTypesData[0].typeID, 
        routeID: routesData[1].routeID,
        maxSpeed: 130,
        totalCoaches: 18,
        operatingDays: ['Monday', 'Wednesday', 'Saturday']
      },
      { 
        trainNumber: '12009', 
        trainName: 'Shatabdi Express', 
        trainTypeID: trainTypesData[1].typeID, 
        routeID: routesData[0].routeID,
        maxSpeed: 140,
        totalCoaches: 16,
        operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
      },
      { 
        trainNumber: '12213', 
        trainName: 'Duronto Express', 
        trainTypeID: trainTypesData[2].typeID, 
        routeID: routesData[3].routeID,
        maxSpeed: 130,
        totalCoaches: 22,
        operatingDays: ['Monday', 'Thursday', 'Saturday']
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
    ]).returning();
    console.log(`✓ Inserted ${trainClassesData.length} train classes`);

    // 7. Insert Train Coaches for first train (12301 - Howrah Rajdhani)
    console.log('Inserting train coaches...');
    const coachesData = [];
    
    // Train 1: Howrah Rajdhani - 18 coaches
    const train1Coaches = [
      { trainID: trainsData[0].trainID, classID: trainClassesData[0].classID, coachPosition: 1, coachDesignation: 'H1', seatCapacity: 18 }, // 1A
      { trainID: trainsData[0].trainID, classID: trainClassesData[1].classID, coachPosition: 2, coachDesignation: 'A1', seatCapacity: 46 }, // 2A
      { trainID: trainsData[0].trainID, classID: trainClassesData[1].classID, coachPosition: 3, coachDesignation: 'A2', seatCapacity: 46 }, // 2A
      { trainID: trainsData[0].trainID, classID: trainClassesData[2].classID, coachPosition: 4, coachDesignation: 'B1', seatCapacity: 64 }, // 3A
      { trainID: trainsData[0].trainID, classID: trainClassesData[2].classID, coachPosition: 5, coachDesignation: 'B2', seatCapacity: 64 }, // 3A
      { trainID: trainsData[0].trainID, classID: trainClassesData[2].classID, coachPosition: 6, coachDesignation: 'B3', seatCapacity: 64 }, // 3A
      { trainID: trainsData[0].trainID, classID: trainClassesData[2].classID, coachPosition: 7, coachDesignation: 'B4', seatCapacity: 64 }, // 3A
    ];

    // Train 2: Mumbai Rajdhani - 20 coaches
    const train2Coaches = [
      { trainID: trainsData[1].trainID, classID: trainClassesData[0].classID, coachPosition: 1, coachDesignation: 'H1', seatCapacity: 18 },
      { trainID: trainsData[1].trainID, classID: trainClassesData[1].classID, coachPosition: 2, coachDesignation: 'A1', seatCapacity: 46 },
      { trainID: trainsData[1].trainID, classID: trainClassesData[1].classID, coachPosition: 3, coachDesignation: 'A2', seatCapacity: 46 },
      { trainID: trainsData[1].trainID, classID: trainClassesData[2].classID, coachPosition: 4, coachDesignation: 'B1', seatCapacity: 64 },
      { trainID: trainsData[1].trainID, classID: trainClassesData[2].classID, coachPosition: 5, coachDesignation: 'B2', seatCapacity: 64 },
    ];

    // Train 3: Chennai Rajdhani - 18 coaches
    const train3Coaches = [
      { trainID: trainsData[2].trainID, classID: trainClassesData[1].classID, coachPosition: 1, coachDesignation: 'A1', seatCapacity: 46 },
      { trainID: trainsData[2].trainID, classID: trainClassesData[2].classID, coachPosition: 2, coachDesignation: 'B1', seatCapacity: 64 },
      { trainID: trainsData[2].trainID, classID: trainClassesData[2].classID, coachPosition: 3, coachDesignation: 'B2', seatCapacity: 64 },
    ];

    const allCoaches = [...train1Coaches, ...train2Coaches, ...train3Coaches];
    const insertedCoaches = await db.insert(trainCoaches).values(allCoaches).returning();
    console.log(`✓ Inserted ${insertedCoaches.length} train coaches`);

    // 8. Insert Train Seats for each coach
    console.log('Inserting train seats...');
    let totalSeats = 0;

    for (const coach of insertedCoaches) {
      const seats = [];
      const classInfo = trainClassesData.find(c => c.classID === coach.classID);
      
      if (classInfo?.hasBerth) {
        // For berth classes (1A, 2A, 3A, SL)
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
          // 2A: 46 seats (4 berths per bay + side berths)
          for (let i = 1; i <= 46; i++) {
            const bay = Math.ceil(i / 6);
            const seatType = i % 6 === 1 ? 'Lower' : i % 6 === 2 ? 'Upper' : 
                           i % 6 === 3 ? 'Lower' : i % 6 === 4 ? 'Upper' :
                           i % 6 === 5 ? 'Side_Lower' : 'Side_Upper';
            seats.push({
              coachID: coach.coachID,
              seatNumber: `${i}`,
              seatType,
              isWindowSeat: i % 6 === 1 || i % 6 === 2 || i % 6 === 5 || i % 6 === 0
            });
          }
        } else if (classInfo.classCode === '3A' || classInfo.classCode === 'SL') {
          // 3A/SL: 64/72 seats (8 berths per bay)
          for (let i = 1; i <= coach.seatCapacity; i++) {
            const bay = Math.ceil(i / 8);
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
        // For seating classes (CC, 2S)
        for (let i = 1; i <= coach.seatCapacity; i++) {
          seats.push({
            coachID: coach.coachID,
            seatNumber: `${i}`,
            seatType: 'Seating',
            isWindowSeat: i % 4 === 1 || i % 4 === 0
          });
        }
      }

      if (seats.length > 0) {
        await db.insert(trainSeats).values(seats);
        totalSeats += seats.length;
      }
    }
    console.log(`✓ Inserted ${totalSeats} train seats`);

    // 9. Insert Train Schedules for first train
    console.log('Inserting train schedules...');
    const schedules = [
      // Train 12301: NDLS to HWH
      { trainID: trainsData[0].trainID, stationID: stationsData[0].stationID, stopSequence: 1, arrivalTime: null, departureTime: '16:55:00', haltTime: 0, distance: '0', platform: '16', dayOfJourney: 1 },
      { trainID: trainsData[0].trainID, stationID: stationsData[9].stationID, stopSequence: 2, arrivalTime: '19:35:00', departureTime: '19:40:00', haltTime: 5, distance: '188', platform: '3', dayOfJourney: 1 },
      { trainID: trainsData[0].trainID, stationID: stationsData[3].stationID, stopSequence: 3, arrivalTime: '10:05:00', departureTime: null, haltTime: 0, distance: '1441', platform: '9', dayOfJourney: 2 },
      
      // Train 12951: NDLS to BCT
      { trainID: trainsData[1].trainID, stationID: stationsData[0].stationID, stopSequence: 1, arrivalTime: null, departureTime: '16:30:00', haltTime: 0, distance: '0', platform: '10', dayOfJourney: 1 },
      { trainID: trainsData[1].trainID, stationID: stationsData[1].stationID, stopSequence: 2, arrivalTime: '08:35:00', departureTime: null, haltTime: 0, distance: '1384', platform: '7', dayOfJourney: 2 },
    ];
    
    const insertedSchedules = await db.insert(trainSchedules).values(schedules).returning();
    console.log(`✓ Inserted ${insertedSchedules.length} train schedules`);

    console.log('\n✅ Successfully seeded all trains data!');
    console.log('\nSummary:');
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
    console.error('Error seeding trains data:', error);
    throw error;
  }
}

// Run the seed function
seedTrainsData()
  .then(() => {
    console.log('\n✅ Seed completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Seed failed:', error);
    process.exit(1);
  });
