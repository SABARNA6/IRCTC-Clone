import express from 'express';
import { authenticate, isAdmin } from '../middleware/auth';
import { validate, registerSchema, loginSchema, trainCreateSchema, trainUpdateSchema, stationCreateSchema, stationUpdateSchema, bookingCreateSchema, paymentCreateSchema } from '../validators';
import * as adminController from '../controllers/adminController';
import * as authController from '../controllers/authController';

const router = express.Router();

// ============ AUTH ROUTES ============
router.post('/auth/register', validate(registerSchema), authController.registerUser);
router.post('/auth/login', validate(loginSchema), authController.loginUser);
router.get('/auth/me', authenticate, authController.getUserProfile);

// ============ ADMIN AUTH ROUTES ============
router.post('/admin/login', adminController.adminLogin);

// ============ TRAIN ROUTES ============
// TODO: Implement train controller
// router.get('/trains', trainController.getAll);
// router.get('/trains/:id', trainController.getById);
// router.post('/trains', authenticate, isAdmin, validate(trainCreateSchema), trainController.create);
// router.put('/trains/:id', authenticate, isAdmin, validate(trainUpdateSchema), trainController.update);
// router.delete('/trains/:id', authenticate, isAdmin, trainController.delete);
// router.get('/trains/:id/schedule', trainController.getSchedule);

// ============ STATION ROUTES ============
// TODO: Implement station controller
// router.get('/stations', stationController.getAll);
// router.get('/stations/:id', stationController.getById);
// router.post('/stations', authenticate, isAdmin, validate(stationCreateSchema), stationController.create);
// router.put('/stations/:id', authenticate, isAdmin, validate(stationUpdateSchema), stationController.update);
// router.delete('/stations/:id', authenticate, isAdmin, stationController.delete);

// ============ BOOKING ROUTES ============
// TODO: Implement booking controller
// router.get('/bookings', authenticate, isAdmin, bookingController.getAll);
// router.get('/bookings/my', authenticate, bookingController.getUserBookings);
// router.get('/bookings/:id', authenticate, bookingController.getById);
// router.post('/bookings', authenticate, validate(bookingCreateSchema), bookingController.create);
// router.post('/bookings/:id/cancel', authenticate, bookingController.cancel);

// ============ USER ROUTES ============
// TODO: Implement user controller
// router.get('/users', authenticate, isAdmin, userController.getAll);
// router.get('/users/:id', authenticate, isAdmin, userController.getById);
// router.patch('/users/:id/status', authenticate, isAdmin, userController.updateStatus);

// ============ PAYMENT ROUTES ============
// TODO: Implement payment controller
// router.get('/payments', authenticate, isAdmin, paymentController.getAll);
// router.get('/payments/:id', authenticate, paymentController.getById);
// router.post('/payments', authenticate, validate(paymentCreateSchema), paymentController.create);
// router.post('/payments/:id/refund', authenticate, isAdmin, paymentController.refund);

// ============ DASHBOARD ROUTES ============
// TODO: Implement dashboard controller
// router.get('/dashboard/stats', authenticate, isAdmin, dashboardController.getStats);
// router.get('/dashboard/recent-bookings', authenticate, isAdmin, dashboardController.getRecentBookings);

// ============ ADMIN ROUTES ============
router.get('/admin/dashboard/stats', adminController.adminAuth, adminController.getDashboardStats);
router.get('/admin/trains', adminController.adminAuth, adminController.getTrains);
router.post('/admin/trains', adminController.adminAuth, adminController.createTrain);
router.put('/admin/trains/:id', adminController.adminAuth, adminController.updateTrain);
router.delete('/admin/trains/:id', adminController.adminAuth, adminController.deleteTrain);
router.get('/admin/stations', adminController.adminAuth, adminController.getStations);
router.post('/admin/stations', adminController.adminAuth, adminController.createStation);
router.put('/admin/stations/:id', adminController.adminAuth, adminController.updateStation);
router.delete('/admin/stations/:id', adminController.adminAuth, adminController.deleteStation);
router.get('/admin/coaches', adminController.adminAuth, adminController.getCoaches);
router.post('/admin/coaches', adminController.adminAuth, adminController.createCoach);
router.put('/admin/coaches/:id', adminController.adminAuth, adminController.updateCoach);
router.delete('/admin/coaches/:id', adminController.adminAuth, adminController.deleteCoach);
router.get('/admin/seats', adminController.adminAuth, adminController.getSeats);
router.post('/admin/seats', adminController.adminAuth, adminController.createSeat);
router.put('/admin/seats/:id', adminController.adminAuth, adminController.updateSeat);
router.delete('/admin/seats/:id', adminController.adminAuth, adminController.deleteSeat);
router.get('/admin/booking-stats', adminController.adminAuth, adminController.getBookingStats);
router.get('/admin/pnr/:pnr', adminController.adminAuth, adminController.getPNRStatus);
router.get('/admin/users', adminController.adminAuth, adminController.getUsers);
router.put('/admin/users/:id', adminController.adminAuth, adminController.updateUser);
router.get('/admin/payments', adminController.adminAuth, adminController.getPayments);
router.get('/admin/seat-conversion-queue', adminController.adminAuth, adminController.getSeatConversionQueue);
router.get('/admin/bookings', adminController.adminAuth, adminController.getBookings);
router.get('/admin/train-seats', adminController.adminAuth, adminController.getTrainSeats);
router.get('/admin/realtime-stats', adminController.adminAuth, adminController.getRealtimeStats);

// ============ PUBLIC TRAIN ROUTES ============
router.get('/trains/:id/classes', adminController.getTrainClasses);

export default router;
