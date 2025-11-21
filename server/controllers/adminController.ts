// import { Request, Response } from 'express';
// import { db } from '../db';
// import { users, bookings, trains, stations, payments, trainCoaches, trainSeats, quotaTypes, passengers, routes } from '../../shared/schema';
// import { eq, sql } from 'drizzle-orm';

import { Request, Response } from 'express';
import { db } from '../db';
import { users, bookings, trains, stations, payments, trainCoaches, trainSeats, quotaTypes, passengers, routes, trainClasses } from '../../shared/schema';
import { eq, sql, distinct } from 'drizzle-orm';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

// Extend Request interface to include admin user
declare global {
  namespace Express {
    interface Request {
      admin?: any;
    }
  }
}

// Admin JWT Authentication Middleware
export const adminAuth = async (req: Request, res: Response, next: any) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ error: 'Admin access token required' });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;

    // Get user from database
    const userData = await db.select().from(users).where(eq(users.userID, decoded.userID)).limit(1);
    if (userData.length === 0) {
      return res.status(401).json({ error: 'Invalid admin token' });
    }

    const user = userData[0];

    // Check if user is active and is admin
    if (!user.isActive) {
      return res.status(401).json({ error: 'Admin account is deactivated' });
    }

    if (!user.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    // Add admin user to request object
    req.admin = user;
    next();

  } catch (error) {
    console.error('Admin token verification error:', error);
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ error: 'Invalid admin token' });
    }
    res.status(500).json({ error: 'Admin authentication failed' });
  }
};

// Admin Login
export const adminLogin = async (req: Request, res: Response) => {
  try {
    console.log('Admin login request received:', req.body);
    const { username, password } = req.body;

    // Validation
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    // Find user by username
    const user = await db.select().from(users).where(eq(users.username, username)).limit(1);
    if (user.length === 0) {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }

    const userData = user[0];

    // Check if user is active and is admin
    if (!userData.isActive) {
      return res.status(401).json({ error: 'Admin account is deactivated' });
    }

    if (!userData.isAdmin) {
      return res.status(403).json({ error: 'Admin access denied' });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, userData.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }

    // Update last login
    await db.update(users)
      .set({ lastLoginAt: new Date() })
      .where(eq(users.userID, userData.userID));

    // Generate JWT token for admin
    const token = jwt.sign(
      {
        userID: userData.userID,
        username: userData.username,
        email: userData.email,
        isAdmin: true
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    // Return admin user data (excluding sensitive info)
    const { passwordHash, salt, ...safeUserData } = userData;

    res.json({
      message: 'Admin login successful',
      admin: safeUserData,
      token
    });

  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Dashboard stats
export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const bookingsToday = await db.select({ count: sql`count(*)` }).from(bookings).where(sql`DATE(${bookings.bookingDate}) = CURRENT_DATE`);
    const revenueToday = await db.select({ total: sql`COALESCE(SUM(${bookings.totalAmount}), 0)` }).from(bookings).where(sql`DATE(${bookings.bookingDate}) = CURRENT_DATE`);
    const activeTrains = await db.select({ count: sql`count(*)` }).from(trains).where(eq(trains.isActive, true));
    const totalUsers = await db.select({ count: sql`count(*)` }).from(users);

    res.json({
      bookingsToday: Number((bookingsToday as any)[0]?.count || 0),
      revenueToday: Number((revenueToday as any)[0]?.total || 0),
      activeTrains: Number((activeTrains as any)[0]?.count || 0),
      totalUsers: Number((totalUsers as any)[0]?.count || 0),
    });
  } catch (error) {
    console.error('getDashboardStats error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
};

// Train CRUD
export const getTrains = async (req: Request, res: Response) => {
  try {
    const trainsList = await db.select().from(trains);
    res.json({ trains: trainsList });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch trains' });
  }
};

export const createTrain = async (req: Request, res: Response) => {
  try {
    const newTrain = await db.insert(trains).values(req.body).returning();
    res.status(201).json({ train: newTrain[0] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create train' });
  }
};

export const updateTrain = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updated = await db.update(trains).set(req.body).where(eq(trains.trainID, Number(id))).returning();
    res.json({ train: updated[0] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update train' });
  }
};

export const deleteTrain = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await db.update(trains).set({ isActive: false }).where(eq(trains.trainID, Number(id)));
    res.json({ message: 'Train deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete train' });
  }
};

// Get classes for a specific train
export const getTrainClasses = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const trainClassesList = await db
      .selectDistinct({
        classID: trainClasses.classID,
        classCode: trainClasses.classCode,
        className: trainClasses.className,
        basePrice: sql<number>`CASE 
          WHEN ${trainClasses.classCode} = '1A' THEN 2500
          WHEN ${trainClasses.classCode} = '2A' THEN 1800
          WHEN ${trainClasses.classCode} = '3A' THEN 1200
          WHEN ${trainClasses.classCode} = 'SL' THEN 400
          WHEN ${trainClasses.classCode} = '2S' THEN 150
          WHEN ${trainClasses.classCode} = 'CC' THEN 800
          WHEN ${trainClasses.classCode} = 'EC' THEN 1200
          ELSE 300
        END`.as('basePrice'),
        isAC: trainClasses.isAC,
        hasBerth: trainClasses.hasBerth
      })
      .from(trainClasses)
      .innerJoin(trainCoaches, eq(trainCoaches.classID, trainClasses.classID))
      .where(eq(trainCoaches.trainID, Number(id)));
    
    res.json({ classes: trainClassesList });
  } catch (error) {
    console.error('Error fetching train classes:', error);
    res.status(500).json({ error: 'Failed to fetch train classes' });
  }
};

// Station CRUD
export const getStations = async (req: Request, res: Response) => {
  try {
    const stationsList = await db.select().from(stations);
    res.json({ stations: stationsList });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stations' });
  }
};

export const createStation = async (req: Request, res: Response) => {
  try {
    const newStation = await db.insert(stations).values(req.body).returning();
    res.status(201).json({ station: newStation[0] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create station' });
  }
};

export const updateStation = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updated = await db.update(stations).set(req.body).where(eq(stations.stationID, Number(id))).returning();
    res.json({ station: updated[0] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update station' });
  }
};

export const deleteStation = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await db.update(stations).set({ isActive: false }).where(eq(stations.stationID, Number(id)));
    res.json({ message: 'Station deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete station' });
  }
};

// Coach CRUD
export const getCoaches = async (req: Request, res: Response) => {
  try {
    const coaches = await db.select({
      coachID: trainCoaches.coachID,
      trainID: trainCoaches.trainID,
      classID: trainCoaches.classID,
      coachPosition: trainCoaches.coachPosition,
      coachDesignation: trainCoaches.coachDesignation,
      seatCapacity: trainCoaches.seatCapacity,
      isActive: trainCoaches.isActive,
      trainName: trains.trainName,
    }).from(trainCoaches).leftJoin(trains, eq(trainCoaches.trainID, trains.trainID));
    res.json({ coaches });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch coaches' });
  }
};

export const createCoach = async (req: Request, res: Response) => {
  try {
    const newCoach = await db.insert(trainCoaches).values(req.body).returning();
    res.status(201).json({ coach: newCoach[0] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create coach' });
  }
};

export const updateCoach = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updated = await db.update(trainCoaches).set(req.body).where(eq(trainCoaches.coachID, Number(id))).returning();
    res.json({ coach: updated[0] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update coach' });
  }
};

export const deleteCoach = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await db.update(trainCoaches).set({ isActive: false }).where(eq(trainCoaches.coachID, Number(id)));
    res.json({ message: 'Coach deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete coach' });
  }
};

// Seat CRUD
export const getSeats = async (req: Request, res: Response) => {
  try {
    const seats = await db.select({
      seatID: trainSeats.seatID,
      coachID: trainSeats.coachID,
      seatNumber: trainSeats.seatNumber,
      seatType: trainSeats.seatType,
      isWindowSeat: trainSeats.isWindowSeat,
      isActive: trainSeats.isActive,
      coachDesignation: trainCoaches.coachDesignation,
    }).from(trainSeats).leftJoin(trainCoaches, eq(trainSeats.coachID, trainCoaches.coachID));
    res.json({ seats });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch seats' });
  }
};

export const createSeat = async (req: Request, res: Response) => {
  try {
    const newSeat = await db.insert(trainSeats).values(req.body).returning();
    res.status(201).json({ seat: newSeat[0] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create seat' });
  }
};

export const updateSeat = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updated = await db.update(trainSeats).set(req.body).where(eq(trainSeats.seatID, Number(id))).returning();
    res.json({ seat: updated[0] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update seat' });
  }
};

export const deleteSeat = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await db.update(trainSeats).set({ isActive: false }).where(eq(trainSeats.seatID, Number(id)));
    res.json({ message: 'Seat deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete seat' });
  }
};

// Booking stats
export const getBookingStats = async (req: Request, res: Response) => {
  try {
    const totalBookings = await db.select({ count: sql`count(*)` }).from(bookings);
    const successfulBookings = await db.select({ count: sql`count(*)` }).from(bookings).where(sql`${bookings.paymentStatus} = 'Completed'`);
    const failedBookings = await db.select({ count: sql`count(*)` }).from(bookings).where(sql`${bookings.paymentStatus} = 'Failed'`);

    const statusCounts = await db.execute(sql`
      SELECT booking_status, COUNT(*) as count
      FROM bookings
      GROUP BY booking_status
    `);

    res.json({
      totalBookings: Number((totalBookings as any)[0]?.count || 0),
      successfulBookings: Number((successfulBookings as any)[0]?.count || 0),
      failedBookings: Number((failedBookings as any)[0]?.count || 0),
      statusBreakdown: (statusCounts as any).rows || [],
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch booking stats' });
  }
};

// PNR monitoring
export const getPNRStatus = async (req: Request, res: Response) => {
  try {
    const { pnr } = req.params;
    const booking = await db.select().from(bookings).where(eq(bookings.pnrNumber, pnr)).limit(1);
    if (!booking.length) {
      return res.status(404).json({ error: 'PNR not found' });
    }
    const passengersList = await db.select().from(passengers).where(eq(passengers.bookingID, booking[0].bookingID));
    res.json({ booking: booking[0], passengers: passengersList });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch PNR status' });
  }
};

// Users
export const getUsers = async (req: Request, res: Response) => {
  try {
    const usersList = await db.select().from(users);
    res.json({ users: usersList });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};

export const updateUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updated = await db.update(users).set(req.body).where(eq(users.userID, Number(id))).returning();
    res.json({ user: updated[0] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update user' });
  }
};

// Payments
export const getPayments = async (req: Request, res: Response) => {
  try {
    const paymentsList = await db.select().from(payments);
    res.json({ payments: paymentsList });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch payments' });
  }
};

// Seat conversion queue
export const getSeatConversionQueue = async (req: Request, res: Response) => {
  try {
    // Placeholder - seat conversion service not implemented yet
    const queue: any[] = [];
    res.json({ queue });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch conversion queue' });
  }
};

// Get routes
export const getRoutes = async (req: Request, res: Response) => {
  try {
    const routesList = await db.select().from(routes);
    res.json({ routes: routesList });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch routes' });
  }
};

// Get railway zones (placeholder)
export const getRailwayZones = async (req: Request, res: Response) => {
  try {
    // Placeholder - zones are not in schema yet
    res.json({ zones: [] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch railway zones' });
  }
};

// Get train types (placeholder)
export const getTrainTypes = async (req: Request, res: Response) => {
  try {
    // Placeholder
    res.json({ types: [] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch train types' });
  }
};

// Get bookings for admin
export const getBookings = async (req: Request, res: Response) => {
  try {
    const bookingsList = await db.select({
      bookingID: bookings.bookingID,
      pnrNumber: bookings.pnrNumber,
      trainID: bookings.trainID,
      bookingStatus: bookings.bookingStatus,
      paymentStatus: bookings.paymentStatus,
      totalAmount: bookings.totalAmount,
      bookingDate: bookings.bookingDate,
      journeyDate: bookings.journeyDate,
      trainName: trains.trainName
    }).from(bookings)
    .leftJoin(trains, eq(bookings.trainID, trains.trainID))
    .orderBy(sql`${bookings.bookingDate} DESC`)
    .limit(100);
    
    res.json({ bookings: bookingsList });
  } catch (error) {
    console.error('getBookings error:', error);
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
};

// Get train seats data
export const getTrainSeats = async (req: Request, res: Response) => {
  try {
    const seatsList = await db.select({
      seatID: trainSeats.seatID,
      trainID: trainCoaches.trainID,
      coachID: trainSeats.coachID,
      seatNumber: trainSeats.seatNumber,
      seatType: trainSeats.seatType,
      isActive: trainSeats.isActive,
      isWindowSeat: trainSeats.isWindowSeat,
      coachDesignation: trainCoaches.coachDesignation
    }).from(trainSeats)
    .leftJoin(trainCoaches, eq(trainSeats.coachID, trainCoaches.coachID));
    
    res.json(seatsList);
  } catch (error) {
    console.error('getTrainSeats error:', error);
    res.status(500).json({ error: 'Failed to fetch train seats' });
  }
};

// Get realtime stats
export const getRealtimeStats = async (req: Request, res: Response) => {
  try {
    const totalCoaches = await db.select({ count: sql`count(*)` })
      .from(trainCoaches)
      .where(eq(trainCoaches.isActive, true));
    
    const totalSeats = await db.select({ count: sql`count(*)` })
      .from(trainSeats)
      .where(eq(trainSeats.isActive, true));
    
    const occupiedSeats = await db.select({ count: sql`count(*)` })
      .from(trainSeats)
      .where(sql`${trainSeats.isActive} = false`);
    
    const totalSeatsCount = Number((totalSeats as any)[0]?.count || 0);
    const occupiedSeatsCount = Number((occupiedSeats as any)[0]?.count || 0);
    const avgOccupancy = totalSeatsCount > 0 ? Math.round((occupiedSeatsCount / totalSeatsCount) * 100 * 100) / 100 : 0;
    
    res.json({
      totalCoaches: Number((totalCoaches as any)[0]?.count || 0),
      totalSeats: totalSeatsCount,
      occupiedSeats: occupiedSeatsCount,
      avgOccupancy
    });
  } catch (error) {
    console.error('getRealtimeStats error:', error);
    res.status(500).json({ error: 'Failed to fetch realtime stats' });
  }
};