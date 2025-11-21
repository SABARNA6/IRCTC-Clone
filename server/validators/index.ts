import { z } from 'zod';

// Auth Validators
export const registerSchema = z.object({
  username: z.string().min(3).max(50),
  email: z.string().email(),
  password: z.string().min(6),
  firstName: z.string().min(1).max(100),
  lastName: z.string().max(100).optional(),
  phoneNumber: z.string().regex(/^[0-9]{10,15}$/),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['Male', 'Female', 'Other']).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

// Train Validators
export const trainCreateSchema = z.object({
  trainNumber: z.string().min(1).max(10),
  trainName: z.string().min(1).max(255),
  trainTypeId: z.number().int().positive().optional(),
  routeId: z.number().int().positive().optional(),
  maxSpeed: z.number().int().positive().optional(),
  totalCoaches: z.number().int().positive().optional(),
  operatingDays: z.any().optional(),
});

export const trainUpdateSchema = trainCreateSchema.partial();

// Station Validators
export const stationCreateSchema = z.object({
  stationCode: z.string().min(2).max(10),
  stationName: z.string().min(1).max(255),
  city: z.string().min(1).max(100),
  state: z.string().min(1).max(100),
  zoneId: z.number().int().positive().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  isMajorStation: z.boolean().optional(),
  platformCount: z.number().int().positive().optional(),
});

export const stationUpdateSchema = stationCreateSchema.partial();

// Booking Validators - Support both snake_case and camelCase for compatibility
export const bookingCreateSchema = z.object({
  // Support both naming conventions
  trainId: z.number().int().positive().optional(),
  train_id: z.number().int().positive().optional(),
  classId: z.number().int().positive().optional(),
  class_id: z.number().int().positive().optional(),
  sourceStationId: z.number().int().positive().optional(),
  source_station_id: z.number().int().positive().optional(),
  destinationStationId: z.number().int().positive().optional(),
  destination_station_id: z.number().int().positive().optional(),
  journeyDate: z.string().optional(), // ISO date string
  journey_date: z.string().optional(),
  totalPassengers: z.number().int().positive().optional(),
  total_passengers: z.number().int().positive().optional(),
  totalAmount: z.number().positive().optional(),
  total_amount: z.number().positive().optional(),
  contactMobile: z.string().optional(),
  contact_mobile: z.string().optional(),
  contactEmail: z.string().email().optional(),
  contact_email: z.string().email().optional(),
  passengers: z.array(z.object({
    passengerName: z.string().min(1).max(255).optional(),
    passenger_name: z.string().min(1).max(255).optional(),
    age: z.number().int().min(1).max(120),
    gender: z.enum(['Male', 'Female', 'Other']),
    berthPreference: z.enum(['Lower', 'Middle', 'Upper', 'Side_Lower', 'Side_Upper', 'No_Preference']).optional(),
    berth_preference: z.enum(['Lower', 'Middle', 'Upper', 'Side_Lower', 'Side_Upper', 'No_Preference']).optional(),
    mealPreference: z.enum(['Veg', 'Non-Veg', 'Jain', 'Vegan', 'None']).optional(),
    meal_preference: z.enum(['Veg', 'Non-Veg', 'Jain', 'Vegan', 'None']).optional(),
  })).min(1).max(6),
  quotaId: z.number().int().positive().optional(),
  quota_id: z.number().int().positive().optional(),
}).refine((data) => {
  // Ensure at least one format of required fields is provided
  return (data.trainId || data.train_id) &&
         (data.classId || data.class_id) &&
         (data.sourceStationId || data.source_station_id) &&
         (data.destinationStationId || data.destination_station_id) &&
         (data.journeyDate || data.journey_date);
}, {
  message: "Required fields must be provided in either camelCase or snake_case format"
});

// Payment Validators
export const paymentCreateSchema = z.object({
  bookingId: z.number().int().positive(),
  paymentMethodId: z.number().int().positive(),
  amount: z.number().positive(),
});

// Validation middleware
export const validate = (schema: z.ZodSchema) => {
  return (req: any, res: any, next: any) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: error.errors,
        });
      }
      next(error);
    }
  };
};
