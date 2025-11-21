import { db } from './db';
import { 
  users, 
  railwayZones, 
  stations, 
  routes,
  trainTypes, 
  trains, 
  trainClasses,
  trainCoaches,
  quotaTypes,
  paymentMethods,
  hotelCategories,
  roomTypes,
  foodCategories,
  eCateringVendors,
  stationVendorMapping
} from '../shared/schema';

export async function seedDatabase() {
  try {
    console.log('🚀 Starting comprehensive database seeding...');

    // Clear existing data in correct order (respecting foreign keys)
    console.log('🧹 Clearing existing data...');
    await db.delete(stationVendorMapping);
    await db.delete(eCateringVendors);
    await db.delete(foodCategories);
    await db.delete(roomTypes);
    await db.delete(hotelCategories);
    await db.delete(paymentMethods);
    await db.delete(quotaTypes);
    await db.delete(trainCoaches);
    await db.delete(trainClasses);
    await db.delete(trains);
    await db.delete(trainTypes);
    await db.delete(routes);
    await db.delete(stations);
    await db.delete(railwayZones);
    await db.delete(users);

    // 1. Seed Railway Zones
    console.log('🏗️ Seeding Railway Zones...');
    await db.insert(railwayZones).values([
      { zoneCode: 'CR', zoneName: 'Central Railway', headquarterCity: 'Mumbai' },
      { zoneCode: 'ER', zoneName: 'Eastern Railway', headquarterCity: 'Kolkata' },
      { zoneCode: 'NR', zoneName: 'Northern Railway', headquarterCity: 'New Delhi' },
      { zoneCode: 'SR', zoneName: 'Southern Railway', headquarterCity: 'Chennai' },
      { zoneCode: 'WR', zoneName: 'Western Railway', headquarterCity: 'Mumbai' },
      { zoneCode: 'SCR', zoneName: 'South Central Railway', headquarterCity: 'Secunderabad' },
      { zoneCode: 'ECR', zoneName: 'East Central Railway', headquarterCity: 'Hajipur' },
      { zoneCode: 'NCR', zoneName: 'North Central Railway', headquarterCity: 'Prayagraj' },
    ]);

    // Get zone IDs for reference
    const insertedZones = await db.select().from(railwayZones);
    const zoneMap = new Map(insertedZones.map(z => [z.zoneCode, z.zoneID]));

    // 2. Seed Stations
    console.log('🚉 Seeding Stations...');
    const stationsData = [
      { stationCode: 'NDLS', stationName: 'NEW DELHI', city: 'Delhi', state: 'Delhi', zoneID: zoneMap.get('NR'), isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 16 },
      { stationCode: 'HWH', stationName: 'HOWRAH JN', city: 'Kolkata', state: 'West Bengal', zoneID: zoneMap.get('ER'), isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 23 },
      { stationCode: 'MMCT', stationName: 'MUMBAI CENTRAL', city: 'Mumbai', state: 'Maharashtra', zoneID: zoneMap.get('WR'), isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 9 },
      { stationCode: 'MAS', stationName: 'CHENNAI CENTRAL', city: 'Chennai', state: 'Tamil Nadu', zoneID: zoneMap.get('SR'), isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 12 },
      { stationCode: 'SBC', stationName: 'BANGALORE CITY', city: 'Bangalore', state: 'Karnataka', zoneID: zoneMap.get('SR'), isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 10 },
      { stationCode: 'HYB', stationName: 'HYDERABAD DECAN', city: 'Hyderabad', state: 'Telangana', zoneID: zoneMap.get('SCR'), isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 6 },
      { stationCode: 'PUNE', stationName: 'PUNE JN', city: 'Pune', state: 'Maharashtra', zoneID: zoneMap.get('CR'), isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 6 },
      { stationCode: 'AGC', stationName: 'AGRA CANTT', city: 'Agra', state: 'Uttar Pradesh', zoneID: zoneMap.get('NCR'), isMajorStation: true, hasCatering: true, hasRetiring: false, platformCount: 5 },
      { stationCode: 'JP', stationName: 'JAIPUR', city: 'Jaipur', state: 'Rajasthan', zoneID: zoneMap.get('NR'), isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 5 },
      { stationCode: 'LKO', stationName: 'LUCKNOW', city: 'Lucknow', state: 'Uttar Pradesh', zoneID: zoneMap.get('NCR'), isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 6 },
      { stationCode: 'BPL', stationName: 'BHOPAL JN', city: 'Bhopal', state: 'Madhya Pradesh', zoneID: zoneMap.get('WR'), isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 6 },
      { stationCode: 'VSKP', stationName: 'VISAKHAPATNAM', city: 'Visakhapatnam', state: 'Andhra Pradesh', zoneID: zoneMap.get('ER'), isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 8 },
      
      // Additional missing stations referenced in BookingModal mappings
      { stationCode: 'KLK', stationName: 'KALKA', city: 'Kalka', state: 'Haryana', zoneID: zoneMap.get('NR'), isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 3 },
      { stationCode: 'DBG', stationName: 'DIBRUGARH', city: 'Dibrugarh', state: 'Assam', zoneID: zoneMap.get('ER'), isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 4 },
      { stationCode: 'BBS', stationName: 'BHUBANESWAR', city: 'Bhubaneswar', state: 'Odisha', zoneID: zoneMap.get('ER'), isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 8 },
      { stationCode: 'ERS', stationName: 'ERNAKULAM JN', city: 'Kochi', state: 'Kerala', zoneID: zoneMap.get('SR'), isMajorStation: true, hasCatering: true, hasRetiring: true, platformCount: 6 },
    ];

    await db.insert(stations).values(stationsData);

    // Get station IDs for reference
    const insertedStations = await db.select().from(stations);
    const stationMap = new Map(insertedStations.map(s => [s.stationCode, s.stationID]));

    // 3. Seed Train Types
    console.log('🚂 Seeding Train Types...');
    await db.insert(trainTypes).values([
      { typeCode: 'EXP', typeName: 'Express', description: 'Regular Express trains', speedCategory: 'Fast', reservationAdvanceDays: 60 },
      { typeCode: 'SF', typeName: 'Superfast', description: 'Superfast trains with limited stops', speedCategory: 'Superfast', reservationAdvanceDays: 60 },
      { typeCode: 'RAJ', typeName: 'Rajdhani', description: 'Premium AC trains connecting capital cities', speedCategory: 'Superfast', reservationAdvanceDays: 60 },
      { typeCode: 'SHT', typeName: 'Shatabdi', description: 'Day time premium AC trains', speedCategory: 'Superfast', reservationAdvanceDays: 60 },
      { typeCode: 'DUR', typeName: 'Duronto', description: 'Non-stop long distance trains', speedCategory: 'Superfast', reservationAdvanceDays: 60 },
      { typeCode: 'VB', typeName: 'Vande Bharat', description: 'Semi high-speed trains', speedCategory: 'Superfast', reservationAdvanceDays: 60 },
    ]);

    // Get train type IDs for reference
    const insertedTrainTypes = await db.select().from(trainTypes);
    const trainTypeMap = new Map(insertedTrainTypes.map(t => [t.typeCode, t.typeID]));

    // 4. Seed Train Classes
    console.log('🎫 Seeding Train Classes...');
    await db.insert(trainClasses).values([
      { classCode: '1A', className: 'First AC', description: 'First Class Air Conditioned', isAC: true, hasBerth: true, seatsPerCoach: 18, displayOrder: 1 },
      { classCode: '2A', className: 'Second AC', description: 'Second Class Air Conditioned', isAC: true, hasBerth: true, seatsPerCoach: 46, displayOrder: 2 },
      { classCode: '3A', className: 'Third AC', description: 'Third Class Air Conditioned', isAC: true, hasBerth: true, seatsPerCoach: 64, displayOrder: 3 },
      { classCode: 'SL', className: 'Sleeper', description: 'Sleeper Class', isAC: false, hasBerth: true, seatsPerCoach: 72, displayOrder: 4 },
      { classCode: 'CC', className: 'Chair Car', description: 'AC Chair Car', isAC: true, hasBerth: false, seatsPerCoach: 78, displayOrder: 5 },
      { classCode: '2S', className: 'Second Seating', description: 'Second Class Seating', isAC: false, hasBerth: false, seatsPerCoach: 108, displayOrder: 6 },
    ]);

    // Get train class IDs for reference
    const insertedTrainClasses = await db.select().from(trainClasses);
    const trainClassMap = new Map(insertedTrainClasses.map(c => [c.classCode, c.classID]));

    // 5. Seed Sample Trains
    console.log('🚄 Seeding Sample Trains...');
    const sampleTrains = [
      {
        trainNumber: '12301',
        trainName: 'Howrah Rajdhani Express',
        trainTypeID: trainTypeMap.get('RAJ'),
        routeID: null,
        maxSpeed: 130,
        totalCoaches: 20,
        operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      },
      {
        trainNumber: '12002',
        trainName: 'New Delhi Bhopal Shatabdi',
        trainTypeID: trainTypeMap.get('SHT'),
        routeID: null,
        maxSpeed: 150,
        totalCoaches: 15,
        operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      },
      {
        trainNumber: '12423',
        trainName: 'Dibrugarh Rajdhani Express',
        trainTypeID: trainTypeMap.get('RAJ'),
        routeID: null,
        maxSpeed: 130,
        totalCoaches: 22,
        operatingDays: ['Tuesday', 'Thursday', 'Sunday'],
      },
      {
        trainNumber: '22691',
        trainName: 'Vande Bharat Express',
        trainTypeID: trainTypeMap.get('VB'),
        routeID: null,
        maxSpeed: 180,
        totalCoaches: 16,
        operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      },
    ];

    await db.insert(trains).values(sampleTrains);

    // 6. Seed Quota Types
    console.log('🎟️ Seeding Quota Types...');
    await db.insert(quotaTypes).values([
      { quotaCode: 'GN', quotaName: 'General', description: 'General Quota', percentageAllocation: '50.0' },
      { quotaCode: 'LD', quotaName: 'Ladies', description: 'Ladies Quota', percentageAllocation: '3.0' },
      { quotaCode: 'SS', quotaName: 'Senior Citizen', description: 'Senior Citizen Quota', percentageAllocation: '5.0' },
      { quotaCode: 'TQ', quotaName: 'Tatkal', description: 'Tatkal Quota', percentageAllocation: '10.0' },
      { quotaCode: 'DF', quotaName: 'Defence', description: 'Defence Quota', percentageAllocation: '2.0' },
      { quotaCode: 'PH', quotaName: 'Physically Handicapped', description: 'Physically Handicapped Quota', percentageAllocation: '1.0' },
    ]);

    // 7. Seed Payment Methods
    console.log('💳 Seeding Payment Methods...');
    await db.insert(paymentMethods).values([
      { methodCode: 'CC', methodName: 'Credit Card', processingCharge: '0.00', maxAmount: '100000' },
      { methodCode: 'DC', methodName: 'Debit Card', processingCharge: '0.00', maxAmount: '50000' },
      { methodCode: 'NB', methodName: 'Net Banking', processingCharge: '0.00', maxAmount: '100000' },
      { methodCode: 'UPI', methodName: 'UPI Payment', processingCharge: '0.00', maxAmount: '100000' },
      { methodCode: 'WALLET', methodName: 'Digital Wallet', processingCharge: '0.00', maxAmount: '50000' },
    ]);

    // 8. Seed Hotel Categories
    console.log('🏨 Seeding Hotel Categories...');
    await db.insert(hotelCategories).values([
      { categoryName: 'Budget', starRating: 1, description: 'Budget accommodation with basic amenities' },
      { categoryName: 'Standard', starRating: 2, description: 'Standard hotels with good amenities' },
      { categoryName: 'Premium', starRating: 3, description: 'Premium hotels with excellent amenities' },
      { categoryName: 'Luxury', starRating: 4, description: 'Luxury hotels with world-class amenities' },
      { categoryName: 'Super Luxury', starRating: 5, description: '5-star hotels with premium services' },
    ]);

    // 9. Seed Room Types
    console.log('🛏️ Seeding Room Types...');
    await db.insert(roomTypes).values([
      { typeCode: 'SR', typeName: 'Single Room', description: 'Single occupancy room with one bed', maxOccupancy: 1, standardOccupancy: 1, bedConfiguration: 'Single Bed', basePrice: '1000.00' },
      { typeCode: 'DR', typeName: 'Double Room', description: 'Double occupancy room with double bed', maxOccupancy: 2, standardOccupancy: 2, bedConfiguration: 'Double Bed', basePrice: '1500.00' },
      { typeCode: 'TR', typeName: 'Twin Room', description: 'Twin beds room for two persons', maxOccupancy: 2, standardOccupancy: 2, bedConfiguration: 'Twin Beds', basePrice: '1600.00' },
      { typeCode: 'SU', typeName: 'Suite', description: 'Luxury suite with separate living area', maxOccupancy: 4, standardOccupancy: 2, bedConfiguration: 'King Bed + Sofa', basePrice: '3000.00' },
      { typeCode: 'FA', typeName: 'Family Room', description: 'Large room suitable for families', maxOccupancy: 6, standardOccupancy: 4, bedConfiguration: 'Multiple Beds', basePrice: '2500.00' },
    ]);

    // 10. Seed Food Categories
    console.log('🍽️ Seeding Food Categories...');
    await db.insert(foodCategories).values([
      { categoryName: 'South Indian', categoryNameHindi: 'दक्षिण भारतीय', description: 'Traditional South Indian dishes', displayOrder: 1 },
      { categoryName: 'North Indian', categoryNameHindi: 'उत्तर भारतीय', description: 'Traditional North Indian dishes', displayOrder: 2 },
      { categoryName: 'Chinese', categoryNameHindi: 'चाइनीज़', description: 'Chinese and Indo-Chinese dishes', displayOrder: 3 },
      { categoryName: 'Snacks', categoryNameHindi: 'नाश्ता', description: 'Light snacks and appetizers', displayOrder: 4 },
      { categoryName: 'Beverages', categoryNameHindi: 'पेय पदार्थ', description: 'Hot and cold beverages', displayOrder: 5 },
      { categoryName: 'Desserts', categoryNameHindi: 'मिठाई', description: 'Indian and international desserts', displayOrder: 6 },
      { categoryName: 'Combo Meals', categoryNameHindi: 'कॉम्बो मील', description: 'Complete meal combinations', displayOrder: 7 },
    ]);

    // 11. Create sample users including admin
    console.log('👤 Creating sample users...');
    await db.insert(users).values([
      {
        username: 'testuser',
        email: 'test@example.com',
        passwordHash: '$2b$10$example_hash', // In real app, hash the password properly
        salt: 'example_salt',
        phoneNumber: '9876543210',
        firstName: 'Test',
        lastName: 'User',
        city: 'Delhi',
        state: 'Delhi',
        country: 'India',
        isEmailVerified: true,
        isPhoneVerified: true,
        isAdmin: false,
      },
      {
        username: 'admin',
        email: 'admin@trainticketconnect.com',
        passwordHash: '$2b$10$68Ume2b2hqhqFRVBRw0ifuP9jr9h0Wgtg5/iM9tVfqarkwEJn8kWe', // password: admin123
        salt: '$2b$10$68Ume2b2hqhqFRVBRw0ifu',
        phoneNumber: '9999999999',
        firstName: 'System',
        lastName: 'Administrator',
        city: 'Delhi',
        state: 'Delhi',
        country: 'India',
        isEmailVerified: true,
        isPhoneVerified: true,
        isAdmin: true,
      },
    ]);

    console.log('✅ Database seeding completed successfully!');
    console.log(`
📊 Seeded Data Summary:
- Railway Zones: ${insertedZones.length}
- Stations: ${stationsData.length}
- Train Types: ${insertedTrainTypes.length}
- Train Classes: ${insertedTrainClasses.length}
- Sample Trains: ${sampleTrains.length}
- Quota Types: 6
- Payment Methods: 5
- Hotel Categories: 5
- Room Types: 5
- Food Categories: 7
- Sample Users: 2 (including 1 admin user)

🚀 Your IRCTC database is ready for use!

Admin Login Credentials:
- Username: admin
- Email: admin@trainticketconnect.com
- Password: admin123
    `);

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  }
}

// Run seeding if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase()
    .then(() => {
      console.log('🎉 Seeding completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Seeding failed:', error);
      process.exit(1);
    });
}