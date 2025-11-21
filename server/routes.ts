import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { TrainService } from "./services/trainService";
import { BookingService } from "./services/bookingService";
import { StationService } from "./services/stationService";
import { HotelService, MealService, PackageService } from "./services/otherServices";
import { EmailService } from "./services/emailService";
import { db, pgClient } from "./storage";
import { stations, trainClasses, quotaTypes, users, userSessions, systemConfigurations, bookings, trains, trainCoaches, trainSeats, passengers, payments } from "../shared/schema";
import { eq, and, ne, desc, not, sql, asc } from "drizzle-orm";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { generateToken } from './utils/jwt';
import { authenticate } from './middleware/auth';
import { validate, bookingCreateSchema } from './validators/index';

// Import admin controller functions
import { 
  adminAuth,
  adminLogin,
  getDashboardStats,
  getTrains as getAdminTrains,
  getStations as getAdminStations,
  getRailwayZones,
  getTrainTypes,
  getRoutes as getAdminRoutes,
  getUsers,
  getCoaches as getAdminCoaches,
  getSeats as getAdminSeats,
  getPayments,
  getSeatConversionQueue
} from './controllers/adminController';

export async function registerRoutes(app: Express): Promise<Server> {
  // Health check and database status endpoint
  app.get('/api/health', async (req, res) => {
    try {
      // Basic health check
      const health = {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development',
        database: {
          connected: false,
          error: null
        }
      };

      // Test database connection
      try {
        const { DatabaseConnectionTest } = await import('./utils/dbTest');
        const dbTest = new DatabaseConnectionTest();
        health.database.connected = await dbTest.testConnection();
        await dbTest.close();
      } catch (error: any) {
        health.database.connected = false;
        health.database.error = error?.message || 'Database connection failed';
      }

      res.json(health);
    } catch (error) {
      res.status(500).json({
        status: 'error',
        timestamp: new Date().toISOString(),
        error: 'Health check failed'
      });
    }
  });

  // System Configuration endpoint
  app.get('/api/system-config/:key', async (req, res) => {
    try {
      const { key } = req.params;
      
      const config = await db
        .select()
        .from(systemConfigurations)
        .where(eq(systemConfigurations.configKey, key))
        .limit(1);

      if (config.length === 0) {
        return res.status(404).json({
          error: 'Configuration not found',
          key: key
        });
      }

      res.json(config[0]);
    } catch (error) {
      console.error('Error fetching system config:', error);
      res.status(500).json({
        error: 'Failed to fetch system configuration',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // ========================
  // PAYMENT PROCESSING ENDPOINTS
  // ========================
  
  // Payment confirmation webhook (called by payment gateways)
  app.post('/api/webhooks/payment', async (req, res) => {
    try {
      const { PaymentService } = await import('./services/paymentService');
      
      // Extract payment data from webhook payload
      const {
        transaction_id: transactionID,
        booking_id: bookingID,
        amount,
        status,
        gateway_transaction_id: gatewayTransactionID,
        gateway_name: paymentGateway
      } = req.body;
      
      if (!transactionID || !bookingID || !amount || !status) {
        return res.status(400).json({
          error: 'Missing required payment data',
          required: ['transaction_id', 'booking_id', 'amount', 'status']
        });
      }
      
      // Map gateway status to our enum
      const paymentStatus = status.toLowerCase() === 'success' ? 'Success' : 
                           status.toLowerCase() === 'failed' ? 'Failed' : 'Pending';
      
      // Process payment and trigger email
      const result = await PaymentService.processPaymentConfirmation({
        transactionID,
        bookingID: Number(bookingID),
        amount: Number(amount),
        paymentGateway,
        gatewayTransactionID,
        paymentStatus
      });
      
      if (result.success) {
        console.log(`💳✅ Payment webhook processed: ${transactionID} - ${paymentStatus}`);
        res.json({
          success: true,
          message: result.message,
          emailSent: result.emailSent,
          transactionID,
          status: paymentStatus
        });
      } else {
        console.error(`💳❌ Payment webhook failed: ${result.message}`);
        res.status(500).json({
          success: false,
          error: result.message
        });
      }
    } catch (error) {
      console.error('💳❌ Payment webhook error:', error);
      res.status(500).json({
        success: false,
        error: 'Payment processing failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
  
  // Manual payment confirmation (for testing/admin)
  app.post('/api/payments/confirm', authenticate, async (req, res) => {
    try {
      const { PaymentService } = await import('./services/paymentService');
      
      const {
        transactionID,
        bookingID,
        amount,
        paymentStatus = 'Success',
        paymentGateway = 'Manual'
      } = req.body;
      
      if (!transactionID || !bookingID || !amount) {
        return res.status(400).json({
          error: 'Missing required fields: transactionID, bookingID, amount'
        });
      }
      
      const result = await PaymentService.processPaymentConfirmation({
        transactionID,
        bookingID: Number(bookingID),
        amount: Number(amount),
        paymentGateway,
        gatewayTransactionID: transactionID,
        paymentStatus
      });
      
      if (result.success) {
        res.json({
          success: true,
          message: result.message,
          emailSent: result.emailSent
        });
      } else {
        res.status(500).json({
          success: false,
          error: result.message
        });
      }
    } catch (error) {
      console.error('💳❌ Manual payment confirmation error:', error);
      res.status(500).json({
        success: false,
        error: 'Payment confirmation failed'
      });
    }
  });
  
  // Get payment status
  app.get('/api/payments/status/:bookingId', authenticate, async (req, res) => {
    try {
      const { PaymentService } = await import('./services/paymentService');
      const { bookingId } = req.params;
      
      const paymentStatus = await PaymentService.getPaymentStatus(Number(bookingId));
      
      if (paymentStatus) {
        res.json({
          success: true,
          payment: paymentStatus
        });
      } else {
        res.status(404).json({
          success: false,
          error: 'Payment record not found'
        });
      }
    } catch (error) {
      console.error('Error fetching payment status:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch payment status'
      });
    }
  });
  
  // Process refund
  app.post('/api/payments/refund', authenticate, async (req, res) => {
    try {
      const { PaymentService } = await import('./services/paymentService');
      const { bookingID, refundAmount, refundReason = 'User requested cancellation' } = req.body;
      
      if (!bookingID || !refundAmount) {
        return res.status(400).json({
          error: 'Missing required fields: bookingID, refundAmount'
        });
      }
      
      const result = await PaymentService.processRefund(
        Number(bookingID),
        Number(refundAmount),
        refundReason
      );
      
      if (result.success) {
        res.json({
          success: true,
          message: result.message
        });
      } else {
        res.status(500).json({
          success: false,
          error: result.message
        });
      }
    } catch (error) {
      console.error('💰❌ Refund processing error:', error);
      res.status(500).json({
        success: false,
        error: 'Refund processing failed'
      });
    }
  });
  
  // Email configuration endpoints
  app.get('/api/email/status', async (req, res) => {
    try {
      const { EmailService } = await import('./services/emailService');
      const emailService = new EmailService();
      
      res.json({
        mode: emailService.getEmailMode(),
        timestamp: new Date().toISOString(),
        status: 'operational'
      });
    } catch (error) {
      res.status(500).json({
        error: 'Failed to get email status',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.post('/api/email/enable-production', async (req, res) => {
    try {
      const { EmailService } = await import('./services/emailService');
      const emailService = new EmailService();
      
      emailService.enableProductionMode();
      
      res.json({
        message: 'Production email mode enabled',
        mode: emailService.getEmailMode(),
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({
        error: 'Failed to enable production email mode',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.post('/api/email/test', async (req, res) => {
    try {
      const { EmailService } = await import('./services/emailService');
      const { recipient = 'sabarnakrishbalu@gmail.com' } = req.body;
      
      const emailService = new EmailService();
      
      // Test booking data
      const testBookingData = {
        booking: {
          pnrNumber: 'TEST' + Date.now(),
          journeyDate: new Date('2025-10-15'),
          bookingDate: new Date(),
          totalAmount: 1500
        },
        train: {
          trainName: 'Test Express',
          trainNumber: 'TE12345'
        },
        sourceStation: {
          stationName: 'Test Source'
        },
        destinationStation: {
          stationName: 'Test Destination'
        },
        passengers: [
          { name: 'Test Passenger', age: 30, gender: 'Male' }
        ],
        userEmail: recipient
      };
      
      const result = await emailService.sendBookingConfirmation(testBookingData);
      
      res.json({
        success: result,
        mode: emailService.getEmailMode(),
        recipient: recipient,
        message: result ? 'Test email sent successfully' : 'Failed to send test email',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({
        error: 'Failed to send test email',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Train routes
  app.get('/api/trains', async (req, res) => {
    try {
      const trains = await TrainService.getAllTrains();
      res.json({ trains });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch trains' });
    }
  });

  app.get('/api/trains/search', async (req, res) => {
    try {
      const { from, to, date } = req.query;
      const trains = await TrainService.searchTrains(
        from as string, 
        to as string, 
        date as string
      );
      res.json({ trains });
    } catch (error) {
      res.status(500).json({ error: 'Failed to search trains' });
    }
  });

  app.get('/api/trains/:id', async (req, res) => {
    try {
      const train = await TrainService.getTrainById(req.params.id);
      if (!train) {
        return res.status(404).json({ error: 'Train not found' });
      }
      res.json(train);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch train' });
    }
  });
// -----------------------------
// TRAIN CARD / COACH SEAT APIS
// -----------------------------

// 1. Get coaches for a train
app.get('/api/trains/:trainId/coaches', async (req, res) => {
  try {
    const { trainId } = req.params;

    // Join with trainClasses so frontend gets classCode / className (fixes "undefined" labels)
    const coaches = await db
      .select({
        coachID: trainCoaches.coachID,
        trainID: trainCoaches.trainID,
        classID: trainCoaches.classID,
        classCode: trainClasses.classCode,
        className: trainClasses.className,
        coachPosition: trainCoaches.coachPosition,
        coachDesignation: trainCoaches.coachDesignation,
        seatCapacity: trainCoaches.seatCapacity,
        isActive: trainCoaches.isActive
      })
      .from(trainCoaches)
      .leftJoin(trainClasses, eq(trainCoaches.classID, trainClasses.classID))
      .where(eq(trainCoaches.trainID, Number(trainId)))
      .orderBy(trainCoaches.coachPosition);

    // A small price map (frontend/consumer can override)
    const classPrices: Record<string, number> = {
      '1A': 3500,
      '2A': 2000,
      '3A': 1200,
      'SL': 500,
      'CC': 800,
      '2S': 300,
      'EC': 1500
    };

    // Ensure a consistent response shape and include basePrice
    const coachesWithMeta = (coaches || []).map((c: any) => {
      const code = (c.classCode as string) || 'GEN';
      return {
        coachID: c.coachID,
        trainID: c.trainID,
        classID: c.classID,
        classCode: code,
        className: c.className || code,
        coachPosition: c.coachPosition,
        coachDesignation: c.coachDesignation,
        seatCapacity: c.seatCapacity,
        isActive: !!c.isActive,
        basePrice: classPrices[code] ?? 500
      };
    });

    res.json({ coaches: coachesWithMeta });
  } catch (error) {
    console.error("Error fetching coaches:", error);
    res.status(500).json({ error: "Failed to fetch coaches" });
  }
});


// 2. Get seats + availability for a coach
app.get('/api/coaches/:coachId/seats', async (req, res) => {
  try {
    const { coachId } = req.params;

    // Note: simplified availability calculation for now (all seats marked available)
    const seats = await db
      .select({
        seatID: trainSeats.seatID,
        seatNumber: trainSeats.seatNumber,
        seatType: trainSeats.seatType,
        isWindowSeat: trainSeats.isWindowSeat,
        isActive: trainSeats.isActive
      })
      .from(trainSeats)
      .where(eq(trainSeats.coachID, Number(coachId)))
      .orderBy(trainSeats.seatNumber);

    // Map seats to include a default availability flag (to be refined later)
    const seatsWithAvailability = seats.map((s: any) => ({ ...s, is_available: true }));

    res.json({ seats: seatsWithAvailability });
  } catch (error) {
    console.error("Error fetching seats:", error);
    res.status(500).json({ error: "Failed to fetch seats" });
  }
});


// 3. Get full Train Card (train + coaches + seats availability)
app.get('/api/trains/:trainId/card', async (req, res) => {
  try {
    const { trainId } = req.params;

    // Fetch train details
    const trainRows = await db
      .select({
        trainID: trains.trainID,
        trainNumber: trains.trainNumber,
        trainName: trains.trainName,
        maxSpeed: trains.maxSpeed,
        totalCoaches: trains.totalCoaches,
        isActive: trains.isActive
      })
      .from(trains)
      .where(eq(trains.trainID, Number(trainId)))
      .limit(1);

    if (!trainRows || trainRows.length === 0) {
      return res.status(404).json({ error: "Train not found" });
    }

    const train = trainRows[0];

    // Fetch coaches with class information
    const coachesRaw = await db
      .select({
        coachID: trainCoaches.coachID,
        classID: trainCoaches.classID,
        classCode: trainClasses.classCode,
        className: trainClasses.className,
        coachPosition: trainCoaches.coachPosition,
        coachDesignation: trainCoaches.coachDesignation,
        seatCapacity: trainCoaches.seatCapacity
      })
      .from(trainCoaches)
      .leftJoin(trainClasses, eq(trainCoaches.classID, trainClasses.classID))
      .where(eq(trainCoaches.trainID, Number(trainId)))
      .orderBy(trainCoaches.coachPosition);

    // Price mapping for different classes
    const classPrices: Record<string, number> = {
      '1A': 3500,
      '2A': 2000,
      '3A': 1200,
      'SL': 500,
      'CC': 800,
      '2S': 300,
      'EC': 1500
    };

    // Attach seats for each coach and add price
    const coaches = [];
    for (let coachRaw of coachesRaw) {
      const seats = await db
        .select({
          seatID: trainSeats.seatID,
          seatNumber: trainSeats.seatNumber,
          seatType: trainSeats.seatType,
          isWindowSeat: trainSeats.isWindowSeat,
          isActive: trainSeats.isActive
        })
        .from(trainSeats)
        .where(eq(trainSeats.coachID, Number(coachRaw.coachID)))
        .orderBy(trainSeats.seatNumber);

      coaches.push({
        ...coachRaw,
        basePrice: classPrices[coachRaw.classCode as string] || 500,
        seats: seats.map((s: any) => ({ ...s, is_available: true }))
      });
    }

    res.json({ train, coaches });

  } catch (error) {
    console.error("Error generating train card:", error);
    res.status(500).json({ error: "Failed to load train card" });
  }
});

  // Station routes
  app.get('/api/stations', async (req, res) => {
    try {
      const allStations = await db.select({
        stationID: stations.stationID,
        stationCode: stations.stationCode,
        stationName: stations.stationName
      }).from(stations).orderBy(stations.stationName);
      res.json({ stations: allStations });
    } catch (error) {
      console.error('Error fetching stations:', error);
      res.status(500).json({ error: 'Failed to fetch stations' });
    }
  });

  app.get('/api/stations/search', async (req, res) => {
    try {
      const { q } = req.query;
      const stations = await StationService.searchStations(q as string);
      res.json({ stations });
    } catch (error) {
      res.status(500).json({ error: 'Failed to search stations' });
    }
  });

  // Train classes routes
  app.get('/api/train-classes', async (req, res) => {
    try {
      const classes = await db.select({
        classID: trainClasses.classID,
        classCode: trainClasses.classCode,
        className: trainClasses.className
      }).from(trainClasses).orderBy(trainClasses.classCode);
      res.json(classes);
    } catch (error) {
      console.error('Error fetching train classes:', error);
      res.status(500).json({ error: 'Failed to fetch train classes' });
    }
  });

  // Get classes for a specific train (used by TrainCard component)
  app.get('/api/trains/:id/classes', async (req, res) => {
    try {
      const { id } = req.params;
      console.log(`📋 Getting classes for train ID: ${id}`);
      
      const trainClassesList = await db
        .select({
          classID: trainClasses.classID,
          classCode: trainClasses.classCode,
          className: trainClasses.className,
          basePrice: sql`CASE 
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
      
      // Remove duplicates manually since groupBy was causing issues
      const uniqueClasses = trainClassesList.reduce((acc, cls) => {
        const existing = acc.find(c => c.classID === cls.classID);
        if (!existing) {
          acc.push(cls);
        }
        return acc;
      }, []);
      
      console.log(`📋 Found ${uniqueClasses.length} classes for train ${id}:`, uniqueClasses);
      res.json({ classes: uniqueClasses });
    } catch (error) {
      console.error('Error fetching train classes:', error);
      res.status(500).json({ 
        error: 'Failed to fetch train classes',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Quota types routes
  app.get('/api/quota-types', async (req, res) => {
    try {
      const quotas = await db.select({
        quotaID: quotaTypes.quotaID,
        quotaCode: quotaTypes.quotaCode,
        quotaName: quotaTypes.quotaName
      }).from(quotaTypes).where(eq(quotaTypes.isActive, true)).orderBy(quotaTypes.quotaName);
      res.json(quotas);
    } catch (error) {
      console.error('Error fetching quota types:', error);
      res.status(500).json({ error: 'Failed to fetch quota types' });
    }
  });

  // ========================
  // DEBUG ENDPOINTS
  // ========================
  
  app.get('/api/debug/train/:trainId/coaches-raw', async (req, res) => {
    try {
      const trainId = Number(req.params.trainId);

      const coachesRaw = await db
        .select({
          coachID: trainCoaches.coachID,
          trainID: trainCoaches.trainID,
          classID: trainCoaches.classID,
          coachPosition: trainCoaches.coachPosition,
          coachDesignation: trainCoaches.coachDesignation,
          seatCapacity: trainCoaches.seatCapacity,
          isActive: trainCoaches.isActive,
          classCode: trainClasses.classCode,
          className: trainClasses.className
        })
        .from(trainCoaches)
        .leftJoin(trainClasses, eq(trainCoaches.classID, trainClasses.classID))
        .where(eq(trainCoaches.trainID, trainId))
        .orderBy(trainCoaches.coachPosition);

      const allClasses = await db
        .select({
          classID: trainClasses.classID,
          classCode: trainClasses.classCode,
          className: trainClasses.className
        })
        .from(trainClasses)
        .orderBy(trainClasses.classCode);

      res.json({ coachesRaw, allClasses });
    } catch (err) {
      console.error('Debug coaches error:', err);
      res.status(500).json({ error: 'Failed to fetch debug info', details: (err as any)?.message || String(err) });
    }
  });

  // Booking routes
  // Seat assignment endpoint - returns an array of seat assignments (may be fewer than requested)
  app.post('/api/bookings/assign-seats', authenticate, async (req, res) => {
    try {
      console.log('Assign seats called by user:', (req as any).user);
      const { train_id, class_code, passenger_count, journey_date } = req.body || {};

      if (!train_id || !class_code || !passenger_count || !journey_date) {
        return res.status(400).json({ error: 'train_id, class_code, passenger_count and journey_date are required' });
      }

      // Find class id for the provided class_code
      const classRow = await db.select().from(trainClasses).where(eq(trainClasses.classCode, String(class_code))).limit(1);
      if (!classRow || classRow.length === 0) {
        return res.status(404).json({ error: 'Class not found' });
      }
      const classID = (classRow as any)[0].classID;

      // Use the new seat allocation service
      const { SeatAllocationService } = await import('./services/seatAllocationService');
      
      const allocationResult = await SeatAllocationService.allocateSeats({
        trainId: Number(train_id),
        classId: classID,
        journeyDate: String(journey_date),
        passengerCount: Number(passenger_count),
        userId: (req as any).user.userId
      });

      if (allocationResult.success) {
        if (allocationResult.bookingStatus === 'Confirmed' && allocationResult.allocatedSeats) {
          // Return seat assignments in the expected format
          const assignments = allocationResult.allocatedSeats.map(seat => ({
            seat_id: seat.seatId,
            seat_number: seat.seatNumber,
            coach_designation: seat.coachDesignation
          }));
          return res.json(assignments);
        } else if (allocationResult.bookingStatus === 'Waitlisted') {
          return res.json({
            waitlisted: true,
            position: allocationResult.waitingListPosition,
            message: allocationResult.message
          });
        }
      }

      return res.status(500).json({ error: 'Seat allocation failed', details: allocationResult.message });
      
    } catch (error) {
      console.error('Seat assignment error:', error);
      return res.status(500).json({ error: 'Seat assignment failed', details: (error as any)?.message || String(error) });
    }
  });

  // Seat availability endpoint
  app.get('/api/trains/:trainId/availability/:classId/:journeyDate', async (req, res) => {
    try {
      const { trainId, classId, journeyDate } = req.params;
      const { SeatAllocationService } = await import('./services/seatAllocationService');
      
      const availability = await SeatAllocationService.getSeatAvailability(
        Number(trainId),
        Number(classId), 
        String(journeyDate)
      );
      
      res.json({ availability });
    } catch (error) {
      console.error('Error fetching seat availability:', error);
      res.status(500).json({ error: 'Failed to fetch seat availability' });
    }
  });

  // Release seat locks endpoint (for cancelled bookings)
  app.post('/api/bookings/release-locks', authenticate, async (req, res) => {
    try {
      const { lockId } = req.body;
      
      if (!lockId) {
        return res.status(400).json({ error: 'Lock ID is required' });
      }
      
      const { SeatAllocationService } = await import('./services/seatAllocationService');
      const success = await SeatAllocationService.releaseSeatLocks(lockId);
      
      if (success) {
        res.json({ message: 'Seat locks released successfully' });
      } else {
        res.status(500).json({ error: 'Failed to release seat locks' });
      }
    } catch (error) {
      console.error('Error releasing seat locks:', error);
      res.status(500).json({ error: 'Failed to release seat locks' });
    }
  });

  // Confirm seat allocation endpoint (called after payment success)
  app.post('/api/bookings/confirm-seats', authenticate, async (req, res) => {
    try {
      const { lockId, bookingId } = req.body;
      
      if (!lockId || !bookingId) {
        return res.status(400).json({ error: 'Lock ID and Booking ID are required' });
      }
      
      const { SeatAllocationService } = await import('./services/seatAllocationService');
      const success = await SeatAllocationService.confirmSeatAllocation(lockId, Number(bookingId));
      
      if (success) {
        res.json({ message: 'Seat allocation confirmed successfully' });
      } else {
        res.status(500).json({ error: 'Failed to confirm seat allocation' });
      }
    } catch (error) {
      console.error('Error confirming seat allocation:', error);
      res.status(500).json({ error: 'Failed to confirm seat allocation' });
    }
  });

  // Create booking - require authentication and inject user id
  app.post('/api/bookings', authenticate, validate(bookingCreateSchema), async (req, res) => {
    try {
      const body = req.body || {};

      // Ensure authenticated user id is present and used for booking
      const authUserId = (req as any).user?.userId ?? (req as any).user?.userID ?? (req as any).user?.id ?? null;
      if (!authUserId) {
        return res.status(401).json({ error: 'Authentication required to create bookings' });
      }

      // normalize into expected key(s) so BookingService picks it up
      body.user_id = body.user_id ?? body.userID ?? body.user?.id ?? authUserId;

      const booking = await BookingService.createBooking(body);
      res.status(201).json(booking);
    } catch (err: any) {
      console.error('Create booking error:', err);
      const message = err?.message ?? 'Failed to create booking';
      res.status(err?.status ?? 500).json({ error: 'Failed to create booking', details: message });
    }
  });

  app.get('/api/bookings/pnr/:pnr', async (req, res) => {
    try {
      const booking = await BookingService.getBookingByPNR(req.params.pnr);
      if (!booking || booking.length === 0) {
        return res.status(404).json({ error: 'Booking not found' });
      }
      res.json(booking[0]);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch booking' });
    }
  });

  app.get('/api/bookings/user/:userId', async (req, res) => {
    try {
      const bookings = await BookingService.getUserBookings(req.params.userId);
      console.log('User bookings fetched:', bookings.length, 'bookings');
      res.json(bookings); // Return array directly
    } catch (error) {
      console.error('Error fetching user bookings:', error);
      res.status(500).json({ error: 'Failed to fetch user bookings' });
    }
  });

  // Debug endpoint to check bookings directly
  app.get('/api/debug/bookings/:userId', async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      console.log('Debug: Checking bookings for user ID:', userId);
      
      // Direct query to check bookings
      const directBookings = await db.select().from(bookings).where(eq(bookings.userID, userId));
      console.log('Direct bookings query result:', directBookings);
      
      res.json({ 
        userId, 
        bookingsCount: directBookings.length, 
        bookings: directBookings 
      });
    } catch (error) {
      console.error('Debug error:', error);
      res.status(500).json({ error: 'Debug failed' });
    }
  });

  app.put('/api/bookings/:id/cancel', async (req, res) => {
    try {
      const result = await BookingService.cancelBooking(req.params.id);
      res.json({ 
        message: 'Booking cancelled successfully',
        success: result.success,
        releasedSeats: result.releasedSeats,
        pnrNumber: result.booking.pnrNumber
      });
    } catch (error) {
      console.error('Cancel booking error:', error);
      res.status(500).json({ error: 'Failed to cancel booking', details: error.message });
    }
  });

  // Download ticket endpoint
  app.get('/api/bookings/:id/ticket', async (req, res) => {
    try {
      const bookingId = req.params.id;
      const booking = await BookingService.getBookingById(bookingId);
      
      if (!booking) {
        return res.status(404).json({ error: 'Booking not found' });
      }

      // Set headers for PDF download
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="ticket-${booking.booking.pnrNumber}.pdf"`);
      
      // Generate and return ticket PDF
      const ticketData = await BookingService.generateTicketPDF(booking);
      res.send(ticketData);
    } catch (error) {
      console.error('Ticket download error:', error);
      res.status(500).json({ error: 'Failed to generate ticket' });
    }
  });

  // Hotel routes
  app.get('/api/hotels', async (req, res) => {
    try {
      const { city } = req.query;
      const hotels = city 
        ? await HotelService.getHotelsByCity(city as string)
        : await HotelService.getAllHotels();
      res.json({ hotels });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch hotels' });
    }
  });

  app.get('/api/hotels/search', async (req, res) => {
    try {
      const { city, checkIn, checkOut, guests, rooms } = req.query;
      const hotels = await HotelService.searchHotelsWithAvailability({
        city: city as string,
        checkIn: checkIn as string,
        checkOut: checkOut as string,
        guests: parseInt(guests as string),
        rooms: parseInt(rooms as string)
      });
      res.json({ hotels });
    } catch (error) {
      res.status(500).json({ error: 'Failed to search hotels' });
    }
  });

  app.get('/api/hotels/cities', async (req, res) => {
    try {
      const cities = await HotelService.getAvailableCities();
      res.json({ cities });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch cities' });
    }
  });

  app.get('/api/room-types', async (req, res) => {
    try {
      const roomTypes = await HotelService.getAllRoomTypes();
      res.json({ roomTypes });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch room types' });
    }
  });

  app.post('/api/hotel-bookings', async (req, res) => {
    try {
      console.log('Hotel booking request:', req.body);
      const booking = await HotelService.createHotelBooking(req.body);
      res.status(201).json(booking);
    } catch (error) {
      console.error('Hotel booking error:', error);
      res.status(500).json({ error: 'Failed to create hotel booking' });
    }
  });

  // Meal routes
  app.get('/api/meals', async (req, res) => {
    try {
      const meals = await MealService.getAllMeals();
      res.json({ meals });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch meals' });
    }
  });

  app.get('/api/meals/categories', async (req, res) => {
    try {
      const categories = await MealService.getMealCategories();
      res.json({ categories });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch meal categories' });
    }
  });

  app.post('/api/meal-orders', async (req, res) => {
    try {
      console.log('Meal order request:', req.body);
      const order = await MealService.createMealOrder(req.body);
      res.status(201).json(order);
    } catch (error) {
      console.error('Meal order error:', error);
      res.status(500).json({ error: 'Failed to create meal order' });
    }
  });

  app.get('/api/hotels/:id', async (req, res) => {
    try {
      const hotel = await HotelService.getHotelById(req.params.id);
      if (!hotel || hotel.length === 0) {
        return res.status(404).json({ error: 'Hotel not found' });
      }
      res.json(hotel[0]);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch hotel' });
    }
  });

  // Meal routes
  app.get('/api/meals', async (req, res) => {
    try {
      const { category } = req.query;
      const meals = category 
        ? await MealService.getMealsByCategory(category as string)
        : await MealService.getAllMeals();
      res.json({ meals });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch meals' });
    }
  });

  // Package routes
  app.get('/api/packages', async (req, res) => {
    try {
      const packages = await PackageService.getAllPackages();
      res.json({ packages });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch packages' });
    }
  });

  app.get('/api/packages/:id', async (req, res) => {
    try {
      const packageData = await PackageService.getPackageById(req.params.id);
      if (!packageData || packageData.length === 0) {
        return res.status(404).json({ error: 'Package not found' });
      }
      res.json(packageData[0]);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch package' });
    }
  });

  // User Authentication routes
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { 
        username, 
        email, 
        password, 
        confirmPassword,
        phoneNumber, 
        firstName, 
        lastName,
        dateOfBirth,
        gender
      } = req.body;

      // Validate required fields
      if (!username || !email || !password || !phoneNumber || !firstName) {
        return res.status(400).json({ 
          error: 'Username, email, password, phone number, and first name are required' 
        });
      }

      // Validate password confirmation
      if (password !== confirmPassword) {
        return res.status(400).json({ 
          error: 'Passwords do not match' 
        });
      }

      // Validate password strength
      if (password.length < 8) {
        return res.status(400).json({ 
          error: 'Password must be at least 8 characters long' 
        });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ 
          error: 'Invalid email format' 
        });
      }

      // Validate Indian phone number format
      const phoneRegex = /^[6-9]\d{9}$/;
      if (!phoneRegex.test(phoneNumber)) {
        return res.status(400).json({ 
          error: 'Invalid phone number format. Use 10-digit Indian mobile number' 
        });
      }

      // Check if user already exists
      const existingUsers = await db
        .select()
        .from(users)
        .where(eq(users.email, email.toLowerCase().trim()))
        .limit(1);

      if (existingUsers.length > 0) {
        return res.status(409).json({ 
          error: 'User with this email already exists' 
        });
      }

      // Check if username already exists
      const existingUsername = await db
        .select()
        .from(users)
        .where(eq(users.username, username.toLowerCase().trim()))
        .limit(1);

      if (existingUsername.length > 0) {
        return res.status(409).json({ 
          error: 'Username already taken' 
        });
      }

      // Check if phone number already exists
      const existingPhone = await db
        .select()
        .from(users)
        .where(eq(users.phoneNumber, phoneNumber))
        .limit(1);

      if (existingPhone.length > 0) {
        return res.status(409).json({ 
          error: 'Phone number already registered' 
        });
      }

      // Generate salt and hash password
      const salt = await bcrypt.genSalt(12);
      const passwordHash = await bcrypt.hash(password, salt);

      // Create new user
      const newUser = await db.insert(users).values({
        username: username.toLowerCase().trim(),
        email: email.toLowerCase().trim(),
        passwordHash,
        salt,
        phoneNumber,
        firstName,
        lastName,
        dateOfBirth: dateOfBirth || null,
        gender: gender || null,
        isActive: true,
        isEmailVerified: false,
        isPhoneVerified: false,
        walletBalance: '0.00'
      }).returning({
        userID: users.userID,
        username: users.username,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        phoneNumber: users.phoneNumber
      });

      res.status(201).json({
        message: 'User registered successfully',
        user: newUser[0]
      });

    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ error: 'Registration failed' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;

      // Validate input
      if (!email || !password) {
        return res.status(400).json({ 
          error: 'Email and password are required' 
        });
      }

      // Find user by email
      const userResults = await db
        .select()
        .from(users)
        .where(eq(users.email, email.toLowerCase().trim()))
        .limit(1);

      if (userResults.length === 0) {
        return res.status(401).json({ 
          error: 'Invalid email or password' 
        });
      }

      const user = userResults[0];

      // Check if account is locked
      if (user.accountLockTime && new Date() < user.accountLockTime) {
        return res.status(423).json({ 
          error: 'Account is locked. Please try again later.' 
        });
      }

      // Check if account is active
      if (!user.isActive) {
        return res.status(403).json({ 
          error: 'Account is deactivated. Please contact support.' 
        });
      }

      // Verify password
      const passwordMatch = await bcrypt.compare(password, user.passwordHash);
      
      if (!passwordMatch) {
        // Increment login attempts
        const newAttempts = (user.loginAttempts || 0) + 1;
        const updateData: any = { loginAttempts: newAttempts };
        
        // Lock account after 5 failed attempts for 30 minutes
        if (newAttempts >= 5) {
          updateData.accountLockTime = new Date(Date.now() + 30 * 60 * 1000);
        }

        await db
          .update(users)
          .set(updateData)
          .where(eq(users.userID, user.userID));

        return res.status(401).json({ 
          error: 'Invalid email or password',
          attemptsRemaining: Math.max(0, 5 - newAttempts)
        });
      }

      // Reset login attempts and update last login
      await db
        .update(users)
        .set({
          loginAttempts: 0,
          accountLockTime: null,
          lastLoginAt: new Date()
        })
        .where(eq(users.userID, user.userID));

      // Create session
      const sessionId = crypto.randomBytes(64).toString('hex');
      const sessionToken = crypto.randomBytes(128).toString('hex');
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

      await db.insert(userSessions).values({
        sessionID: sessionId,
        userID: user.userID,
        sessionToken,
        deviceInfo: req.headers['user-agent'] || null,
        ipAddress: req.ip || req.connection.remoteAddress || null,
        userAgent: req.headers['user-agent'] || null,
        expiresAt,
        createdAt: new Date(),
        lastActivityAt: new Date()
      });

      // Generate JWT token for API authentication
      const jwtToken = generateToken(user.userID, user.email);

      // Return user data (excluding sensitive information)
      const userData = {
        userID: user.userID,
        id: user.userID, // Add id alias for frontend compatibility
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phoneNumber: user.phoneNumber,
        city: user.city,
        isEmailVerified: user.isEmailVerified,
        isPhoneVerified: user.isPhoneVerified,
        walletBalance: user.walletBalance
      };

      res.json({
        message: 'Login successful',
        user: userData,
        sessionId,
        token: jwtToken, // JWT token for API calls
        expiresAt
      });

    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Login failed' });
    }
  });

  // Admin login route
  app.post('/api/admin/login', adminLogin);

  app.get('/api/auth/profile', async (req, res) => {
    try {
      // TODO: Implement get user profile
      res.status(501).json({ error: 'Profile not implemented yet' });
    } catch (error) {
      res.status(500).json({ error: 'Profile fetch failed' });
    }
  });
  
  // Admin routes with authentication
  app.get('/api/admin/dashboard/stats', adminAuth, getDashboardStats);
  app.get('/api/admin/trains', adminAuth, getAdminTrains);
  // app.post('/api/admin/trains', adminAuth, createTrain); // TODO: Fix admin controller
  // app.put('/api/admin/trains/:id', adminAuth, updateTrain); // TODO: Fix admin controller
  // app.delete('/api/admin/trains/:id', adminAuth, deleteTrain); // TODO: Fix admin controller
  app.get('/api/admin/stations', adminAuth, getAdminStations);
  // app.post('/api/admin/stations', adminAuth, createStation); // TODO: Fix admin controller
  // app.put('/api/admin/stations/:id', adminAuth, updateStation); // TODO: Fix admin controller
  // app.delete('/api/admin/stations/:id', adminAuth, deleteStation); // TODO: Fix admin controller
  app.get('/api/admin/users', adminAuth, getUsers);
  app.get('/api/admin/railway-zones', adminAuth, getRailwayZones);
  app.get('/api/admin/train-types', adminAuth, getTrainTypes);
  app.get('/api/admin/routes', adminAuth, getAdminRoutes);

  // Add missing admin endpoints
  app.get('/api/admin/bookings', adminAuth, async (req, res) => {
    try {
      const bookingsData = await db
        .select({
          bookingID: bookings.bookingID,
          pnrNumber: bookings.pnrNumber,
          bookingStatus: bookings.bookingStatus,
          totalAmount: bookings.totalAmount,
          bookingDate: bookings.bookingDate,
          journeyDate: bookings.journeyDate,
          userID: bookings.userID,
          trainID: bookings.trainID,
          sourceStationID: bookings.sourceStationID,
          destinationStationID: bookings.destinationStationID
        })
        .from(bookings)
        .orderBy(desc(bookings.bookingDate))
        .limit(50);
      
      res.json({ bookings: bookingsData, total: bookingsData.length });
    } catch (error) {
      console.error('Error fetching bookings:', error);
      res.status(500).json({ error: 'Failed to fetch bookings' });
    }
  });

  app.get('/api/admin/payments', adminAuth, async (req, res) => {
    try {
      const paymentsData = await db
        .select()
        .from(payments)
        .orderBy(desc(payments.paymentDate))
        .limit(50);
      
      res.json({ payments: paymentsData, total: paymentsData.length });
    } catch (error) {
      console.error('Error fetching payments:', error);
      res.status(500).json({ error: 'Failed to fetch payments' });
    }
  });

  app.get('/api/admin/seat-conversion-queue', adminAuth, async (req, res) => {
    try {
      const { SeatConversionService } = await import('./services/seatConversionService');
      const queue = await SeatConversionService.getConversionQueue();
      res.json({ queue });
    } catch (error) {
      console.error('Error fetching conversion queue:', error);
      res.status(500).json({ error: 'Failed to fetch conversion queue' });
    }
  });

  app.get('/api/admin/recent-activity', adminAuth, async (req, res) => {
    try {
      const recentBookings = await db
        .select({
          bookingID: bookings.bookingID,
          pnrNumber: bookings.pnrNumber,
          bookingStatus: bookings.bookingStatus,
          totalAmount: bookings.totalAmount,
          bookingDate: bookings.bookingDate,
          userID: bookings.userID
        })
        .from(bookings)
        .orderBy(desc(bookings.bookingDate))
        .limit(10);
      
      res.json({ recentBookings });
    } catch (error) {
      console.error('Error fetching recent activity:', error);
      res.status(500).json({ error: 'Failed to fetch recent activity' });
    }
  });

  app.get('/api/admin/system-health', adminAuth, async (req, res) => {
    try {
      const dbHealth = await db.select().from(users).limit(1);
      const timestamp = new Date().toISOString();
      
      res.json({
        services: [
          { name: 'Database', status: 'operational', uptime: '99.9%', lastCheck: timestamp },
          { name: 'Booking System', status: 'operational', uptime: '99.7%', lastCheck: timestamp },
          { name: 'Payment Gateway', status: 'operational', uptime: '98.5%', lastCheck: timestamp },
          { name: 'Email Service', status: 'operational', uptime: '99.2%', lastCheck: timestamp }
        ]
      });
    } catch (error) {
      console.error('Error checking system health:', error);
      res.status(500).json({ error: 'Failed to check system health' });
    }
  });

  // Add missing admin endpoints
  app.get('/api/admin/coaches', adminAuth, async (req, res) => {
    try {
      const result = await db
        .select({
          coachID: trainCoaches.coachID,
          trainID: trainCoaches.trainID,
          classID: trainCoaches.classID,
          coachPosition: trainCoaches.coachPosition,
          coachDesignation: trainCoaches.coachDesignation,
          seatCapacity: trainCoaches.seatCapacity,
          isActive: trainCoaches.isActive,
          trainName: trains.trainName,
          className: trainClasses.className
        })
        .from(trainCoaches)
        .leftJoin(trains, eq(trainCoaches.trainID, trains.trainID))
        .leftJoin(trainClasses, eq(trainCoaches.classID, trainClasses.classID))
        .limit(100);
      res.json({ coaches: result });
    } catch (error) {
      console.error('Error fetching coaches:', error);
      res.status(500).json({ error: 'Failed to fetch coaches' });
    }
  });

  app.post('/api/admin/coaches', adminAuth, async (req, res) => {
    try {
      const result = await db.insert(trainCoaches).values(req.body).returning();
      res.json({ coach: result[0] });
    } catch (error) {
      console.error('Error creating coach:', error);
      res.status(500).json({ error: 'Failed to create coach' });
    }
  });

  app.delete('/api/admin/coaches/:id', adminAuth, async (req, res) => {
    try {
      await db.delete(trainCoaches).where(eq(trainCoaches.coachID, Number(req.params.id)));
      res.json({ success: true });
    } catch (error) {
      console.error('Error deleting coach:', error);
      res.status(500).json({ error: 'Failed to delete coach' });
    }
  });

  app.get('/api/admin/seats', adminAuth, async (req, res) => {
    try {
      const result = await db
        .select({
          seatID: trainSeats.seatID,
          coachID: trainSeats.coachID,
          seatNumber: trainSeats.seatNumber,
          seatType: trainSeats.seatType,
          isWindowSeat: trainSeats.isWindowSeat,
          isActive: trainSeats.isActive,
          coachDesignation: trainCoaches.coachDesignation
        })
        .from(trainSeats)
        .leftJoin(trainCoaches, eq(trainSeats.coachID, trainCoaches.coachID))
        .limit(100);
      res.json({ seats: result });
    } catch (error) {
      console.error('Error fetching seats:', error);
      res.status(500).json({ error: 'Failed to fetch seats' });
    }
  });

  app.post('/api/admin/seats', adminAuth, async (req, res) => {
    try {
      const result = await db.insert(trainSeats).values(req.body).returning();
      res.json({ seat: result[0] });
    } catch (error) {
      console.error('Error creating seat:', error);
      res.status(500).json({ error: 'Failed to create seat' });
    }
  });

  app.delete('/api/admin/seats/:id', adminAuth, async (req, res) => {
    try {
      await db.delete(trainSeats).where(eq(trainSeats.seatID, BigInt(req.params.id)));
      res.json({ success: true });
    } catch (error) {
      console.error('Error deleting seat:', error);
      res.status(500).json({ error: 'Failed to delete seat' });
    }
  });

  app.get('/api/admin/booking-stats', adminAuth, async (req, res) => {
    try {
      const totalBookings = await db.select({ count: sql<number>`count(*)` }).from(bookings);
      const statusBreakdown = await db.select({
        booking_status: bookings.bookingStatus,
        count: sql<number>`count(*)`
      }).from(bookings).groupBy(bookings.bookingStatus);
      
      res.json({
        totalBookings: Number(totalBookings[0]?.count || 0),
        successfulBookings: Number(statusBreakdown.find(s => s.booking_status === 'Confirmed')?.count || 0),
        failedBookings: Number(statusBreakdown.find(s => s.booking_status === 'Cancelled')?.count || 0),
        statusBreakdown
      });
    } catch (error) {
      console.error('Error fetching booking stats:', error);
      res.json({ totalBookings: 0, successfulBookings: 0, failedBookings: 0, statusBreakdown: [] });
    }
  });

  app.get('/api/admin/payments', adminAuth, async (req, res) => {
    res.json({ payments: [] });
  });

  app.get('/api/admin/seat-conversion-queue', adminAuth, async (req, res) => {
    res.json({ queue: [] });
  });

  // Waitlist processor management endpoints
  app.get('/api/admin/waitlist/status', adminAuth, async (req, res) => {
    try {
      const { WaitlistProcessorService } = await import('./services/waitlistProcessorService');
      const status = WaitlistProcessorService.getStatus();
      res.json({ status });
    } catch (error) {
      console.error('Error getting waitlist status:', error);
      res.status(500).json({ error: 'Failed to get waitlist status' });
    }
  });

  app.post('/api/admin/waitlist/start', adminAuth, async (req, res) => {
    try {
      const { WaitlistProcessorService } = await import('./services/waitlistProcessorService');
      WaitlistProcessorService.start();
      res.json({ message: 'Waitlist processor started successfully' });
    } catch (error) {
      console.error('Error starting waitlist processor:', error);
      res.status(500).json({ error: 'Failed to start waitlist processor' });
    }
  });

  app.post('/api/admin/waitlist/stop', adminAuth, async (req, res) => {
    try {
      const { WaitlistProcessorService } = await import('./services/waitlistProcessorService');
      WaitlistProcessorService.stop();
      res.json({ message: 'Waitlist processor stopped successfully' });
    } catch (error) {
      console.error('Error stopping waitlist processor:', error);
      res.status(500).json({ error: 'Failed to stop waitlist processor' });
    }
  });

  app.post('/api/admin/waitlist/process-now', adminAuth, async (req, res) => {
    try {
      const { WaitlistProcessorService } = await import('./services/waitlistProcessorService');
      // Trigger immediate processing by restarting the service
      WaitlistProcessorService.stop();
      WaitlistProcessorService.start();
      res.json({ message: 'Waitlist processing triggered successfully' });
    } catch (error) {
      console.error('Error triggering waitlist processing:', error);
      res.status(500).json({ error: 'Failed to trigger waitlist processing' });
    }
  });

  // Get waitlisted passengers (for admin monitoring)
  app.get('/api/admin/waitlist/passengers', adminAuth, async (req, res) => {
    try {
      const waitlistedPassengers = await db
        .select({
          passengerID: passengers.passengerID,
          passengerName: passengers.passengerName,
          age: passengers.age,
          waitingListPosition: passengers.waitingListPosition,
          pnrNumber: bookings.pnrNumber,
          trainName: trains.trainName,
          journeyDate: bookings.journeyDate,
          bookingDate: bookings.bookingDate
        })
        .from(passengers)
        .leftJoin(bookings, eq(passengers.bookingID, bookings.bookingID))
        .leftJoin(trains, eq(bookings.trainID, trains.trainID))
        .where(eq(passengers.currentStatus, 'Waitlisted'))
        .orderBy(
          bookings.trainID,
          asc(passengers.waitingListPosition)
        );

      res.json({ waitlistedPassengers });
    } catch (error) {
      console.error('Error fetching waitlisted passengers:', error);
      res.status(500).json({ error: 'Failed to fetch waitlisted passengers' });
    }
  });
  app.post('/api/email/confirmation', async (req: Request, res: Response) => {
    try {
      console.log('📧 Email confirmation request received:', req.body);
      
      const { bookingId, userEmail } = req.body;

      if (!bookingId || !userEmail) {
        console.log('❌ Missing required fields:', { bookingId, userEmail });
        return res.status(400).json({
          error: 'Missing required fields: bookingId and userEmail'
        });
      }

      console.log(`📧 Fetching booking details for email confirmation: ${bookingId}`);

      // Fetch booking details from database
      const bookingData = await db
        .select({
          // Booking details
          bookingId: bookings.bookingID,
          pnrNumber: bookings.pnrNumber,
          journeyDate: bookings.journeyDate,
          bookingDate: bookings.bookingDate,
          totalAmount: bookings.totalAmount,
          classCode: trainClasses.classCode,
          
          // Train details
          trainId: trains.trainID,
          trainName: trains.trainName,
          trainNumber: trains.trainNumber,
          
          // Station IDs
          sourceStationId: bookings.sourceStationID,
          destinationStationId: bookings.destinationStationID
        })
        .from(bookings)
        .leftJoin(trains, eq(bookings.trainID, trains.trainID))
        .leftJoin(trainClasses, eq(bookings.classID, trainClasses.classID))
        .where(eq(bookings.bookingID, Number(bookingId)))
        .limit(1);

      console.log(`📧 Booking query result:`, bookingData);

      if (!bookingData.length) {
        return res.status(404).json({
          error: 'Booking not found'
        });
      }

      const booking = bookingData[0];
      console.log(`📧 Booking details:`, booking);

      // Fetch station names separately
      const sourceStationData = await db
        .select({ stationName: stations.stationName })
        .from(stations)
        .where(eq(stations.stationID, booking.sourceStationId))
        .limit(1);
      
      const destinationStationData = await db
        .select({ stationName: stations.stationName })
        .from(stations)
        .where(eq(stations.stationID, booking.destinationStationId))
        .limit(1);

      console.log(`📧 Source station:`, sourceStationData);
      console.log(`📧 Destination station:`, destinationStationData);

      // Fetch passengers for this booking
      const passengersData = await db
        .select({
          name: passengers.passengerName,
          age: passengers.age,
          gender: passengers.gender
        })
        .from(passengers)
        .where(eq(passengers.bookingID, Number(bookingId)));

      console.log(`📧 Passengers data:`, passengersData);

      // Prepare email data in the format expected by EmailService
      const emailData = {
        booking: {
          pnrNumber: booking.pnrNumber,
          journeyDate: booking.journeyDate,
          bookingDate: booking.bookingDate,
          totalAmount: booking.totalAmount,
          classCode: booking.classCode
        },
        train: {
          trainName: booking.trainName,
          trainNumber: booking.trainNumber
        },
        sourceStation: {
          stationName: sourceStationData.length > 0 ? sourceStationData[0].stationName : 'Unknown Station'
        },
        destinationStation: {
          stationName: destinationStationData.length > 0 ? destinationStationData[0].stationName : 'Unknown Station'
        },
        passengers: passengersData,
        userEmail: userEmail
      };

      console.log(`📧 Prepared email data:`, JSON.stringify(emailData, null, 2));

      console.log(`📧 Sending booking confirmation email for PNR: ${booking.pnrNumber}`);

      // Use the project's EmailService to send the confirmation
      const { EmailService } = await import('./services/emailService');
      const emailService = new EmailService();

      const sent = await emailService.sendBookingConfirmation(emailData);

      if (sent) {
        console.log(`✅ Booking confirmation email sent successfully for PNR: ${booking.pnrNumber}`);
        return res.json({ 
          success: true, 
          message: 'Confirmation email sent successfully',
          pnrNumber: booking.pnrNumber
        });
      } else {
        console.error(`❌ Failed to send confirmation email for PNR: ${booking.pnrNumber}`);
        return res.status(500).json({ 
          success: false, 
          error: 'Failed to send confirmation email' 
        });
      }
    } catch (err: any) {
      console.error('📧❌ Email confirmation error:', err);
      console.error('📧❌ Error stack:', err.stack);
      return res.status(500).json({
        success: false,
        error: 'Internal server error while sending confirmation email',
        details: err?.message || String(err)
      });
    }
  });


  app.post('/api/email/cancellation', async (req: Request, res: Response) => {
    try {
      const { recipient, bookingDetails, cancellationReason = 'Cancelled by user' } = req.body || {};

      if (!recipient || !bookingDetails) {
        return res.status(400).json({
          error: 'Missing required fields: recipient and bookingDetails'
        });
      }

      const { EmailService } = await import('./services/emailService');
      const emailService = new EmailService();

      const payload = {
        ...bookingDetails,
        userEmail: recipient,
        cancellationReason
      };

      const sent = await emailService.sendCancellationEmail(payload);

      if (sent) {
        return res.json({ success: true, message: 'Cancellation email queued/sent' });
      } else {
        return res.status(500).json({ success: false, error: 'Failed to send cancellation email' });
      }
    } catch (err: any) {
      console.error('Email cancellation error:', err);
      return res.status(500).json({
        success: false,
        error: 'Internal server error',
        details: err?.message || String(err)
      });
    }
  });
  const httpServer = createServer(app);
  return httpServer;
}

