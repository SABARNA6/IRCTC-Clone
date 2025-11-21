import { sql, eq } from "drizzle-orm";
import { 
  pgTable, 
  text, 
  varchar, 
  integer, 
  decimal, 
  timestamp, 
  boolean, 
  json,
  bigint,
  date,
  time,
  pgEnum,
  index,
  uniqueIndex
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ================================================================
// ENUMS
// ================================================================

export const genderEnum = pgEnum('gender', ['Male', 'Female', 'Other', 'Transgender']);
export const trainDaysEnum = pgEnum('train_days', ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);
export const bookingStatusEnum = pgEnum('booking_status', ['Confirmed', 'RAC', 'Waitlisted', 'Cancelled', 'Chart_Prepared']);
export const paymentStatusEnum = pgEnum('payment_status', ['Pending', 'Completed', 'Failed', 'Refunded', 'Partially_Refunded']);
export const bookingChannelEnum = pgEnum('booking_channel', ['Website', 'Mobile_App', 'Counter', 'Agent']);
export const currentStatusEnum = pgEnum('current_status', ['Confirmed', 'RAC', 'Waitlisted', 'Cancelled']);
export const seatTypeEnum = pgEnum('seat_type', ['Lower', 'Middle', 'Upper', 'Side_Lower', 'Side_Upper', 'Seating']);
export const berthPreferenceEnum = pgEnum('berth_preference', ['Lower', 'Middle', 'Upper', 'Side_Lower', 'Side_Upper', 'No_Preference']);
export const passengerIdTypeEnum = pgEnum('passenger_id_type', ['Aadhaar', 'PAN', 'Voter', 'Passport', 'Driving_License']);
export const mealPreferenceEnum = pgEnum('meal_preference', ['Veg', 'Non_Veg', 'Jain', 'None']);
export const orderStatusEnum = pgEnum('order_status', ['Placed', 'Confirmed', 'Preparing', 'Ready', 'Out_for_Delivery', 'Delivered', 'Cancelled']);
export const orderTypeEnum = pgEnum('order_type', ['Delivery', 'Pickup']);
export const hotelBookingStatusEnum = pgEnum('hotel_booking_status', ['Confirmed', 'Checked_In', 'Checked_Out', 'Cancelled', 'No_Show']);

// ================================================================
// CORE USER MANAGEMENT SYSTEM
// ================================================================

export const users = pgTable("users", {
  userID: bigint("user_id", { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
  username: varchar("username", { length: 50 }).unique().notNull(),
  email: varchar("email", { length: 255 }).unique().notNull(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  salt: varchar("salt", { length: 255 }).notNull(),
  phoneNumber: varchar("phone_number", { length: 15 }).unique().notNull(),
  aadhaarNumber: varchar("aadhaar_number", { length: 12 }).unique(),
  isAadhaarVerified: boolean("is_aadhaar_verified").default(false),
  panNumber: varchar("pan_number", { length: 10 }),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }),
  dateOfBirth: date("date_of_birth"),
  gender: genderEnum("gender"),
  address: text("address"),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 100 }),
  pinCode: varchar("pin_code", { length: 10 }),
  country: varchar("country", { length: 100 }).default('India'),
  profilePicture: varchar("profile_picture", { length: 255 }),
  isActive: boolean("is_active").default(true),
  isEmailVerified: boolean("is_email_verified").default(false),
  isPhoneVerified: boolean("is_phone_verified").default(false),
  walletBalance: decimal("wallet_balance", { precision: 12, scale: 2 }).default('0.00'),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()),
  lastLoginAt: timestamp("last_login_at"),
  loginAttempts: integer("login_attempts").default(0),
  accountLockTime: timestamp("account_lock_time"),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  isAdmin: boolean("is_admin").default(false),
}, (table) => ({
  usernameIdx: index("idx_users_username").on(table.username),
  emailIdx: index("idx_users_email").on(table.email),
  phoneIdx: index("idx_users_phone").on(table.phoneNumber),
}));

export const userSessions = pgTable("user_sessions", {
  sessionID: varchar("session_id", { length: 128 }).primaryKey(),
  userID: bigint("user_id", { mode: 'number' }).references(() => users.userID, { onDelete: 'cascade' }).notNull(),
  sessionToken: varchar("session_token", { length: 512 }).unique().notNull(),
  deviceInfo: text("device_info"),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  locationInfo: json("location_info"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  expiresAt: timestamp("expires_at").notNull(),
  lastActivityAt: timestamp("last_activity_at").defaultNow(),
}, (table) => ({
  userIdx: index("idx_user_sessions_user").on(table.userID),
  tokenIdx: index("idx_user_sessions_token").on(table.sessionToken),
  expiresIdx: index("idx_user_sessions_expires").on(table.expiresAt),
}));

// ================================================================
// INDIAN RAILWAY INFRASTRUCTURE
// ================================================================

export const railwayZones = pgTable("railway_zones", {
  zoneID: integer("zone_id").primaryKey().generatedByDefaultAsIdentity(),
  zoneCode: varchar("zone_code", { length: 10 }).unique().notNull(),
  zoneName: varchar("zone_name", { length: 100 }).notNull(),
  headquarterCity: varchar("headquarter_city", { length: 100 }),
  isActive: boolean("is_active").default(true),
});

export const stations = pgTable("stations", {
  stationID: integer("station_id").primaryKey().generatedByDefaultAsIdentity(),
  stationCode: varchar("station_code", { length: 10 }).unique().notNull(),
  stationName: varchar("station_name", { length: 255 }).notNull(),
  city: varchar("city", { length: 100 }).notNull(),
  state: varchar("state", { length: 100 }).notNull(),
  zoneID: integer("zone_id").references(() => railwayZones.zoneID),
  latitude: decimal("latitude", { precision: 10, scale: 8 }),
  longitude: decimal("longitude", { precision: 11, scale: 8 }),
  elevation: integer("elevation"),
  isMajorStation: boolean("is_major_station").default(false),
  hasCatering: boolean("has_catering").default(false),
  hasRetiring: boolean("has_retiring").default(false),
  platformCount: integer("platform_count").default(1),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()),
}, (table) => ({
  codeIdx: index("idx_stations_code").on(table.stationCode),
  cityIdx: index("idx_stations_city").on(table.city),
  zoneIdx: index("idx_stations_zone").on(table.zoneID),
}));

export const routes = pgTable("routes", {
  routeID: integer("route_id").primaryKey().generatedByDefaultAsIdentity(),
  routeCode: varchar("route_code", { length: 20 }).unique(),
  sourceStationID: integer("source_station_id").references(() => stations.stationID).notNull(),
  destinationStationID: integer("destination_station_id").references(() => stations.stationID).notNull(),
  distance: decimal("distance", { precision: 10, scale: 2 }).notNull(),
  isActive: boolean("is_active").default(true),
}, (table) => ({
  sourceDestIdx: index("idx_routes_source_dest").on(table.sourceStationID, table.destinationStationID),
}));

// ================================================================
// TRAIN MANAGEMENT SYSTEM
// ================================================================

export const trainTypes = pgTable("train_types", {
  typeID: integer("type_id").primaryKey().generatedByDefaultAsIdentity(),
  typeCode: varchar("type_code", { length: 10 }).unique().notNull(),
  typeName: varchar("type_name", { length: 50 }).notNull(),
  description: text("description"),
  speedCategory: varchar("speed_category", { length: 20 }),
  reservationAdvanceDays: integer("reservation_advance_days").default(120),
});

export const trains = pgTable("trains", {
  trainID: integer("train_id").primaryKey().generatedByDefaultAsIdentity(),
  trainNumber: varchar("train_number", { length: 10 }).unique().notNull(),
  trainName: varchar("train_name", { length: 255 }).notNull(),
  trainTypeID: integer("train_type_id").references(() => trainTypes.typeID),
  routeID: integer("route_id").references(() => routes.routeID),
  maxSpeed: integer("max_speed"),
  totalCoaches: integer("total_coaches"),
  isActive: boolean("is_active").default(true),
  introductionDate: date("introduction_date"),
  withdrawalDate: date("withdrawal_date"),
  operatingDays: json("operating_days").$type<string[]>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()),
}, (table) => ({
  numberIdx: index("idx_trains_number").on(table.trainNumber),
  typeIdx: index("idx_trains_type").on(table.trainTypeID),
}));

export const trainSchedules = pgTable("train_schedules", {
  scheduleID: integer("schedule_id").primaryKey().generatedByDefaultAsIdentity(),
  trainID: integer("train_id").references(() => trains.trainID).notNull(),
  stationID: integer("station_id").references(() => stations.stationID).notNull(),
  stopSequence: integer("stop_sequence").notNull(),
  arrivalTime: time("arrival_time"),
  departureTime: time("departure_time"),
  haltTime: integer("halt_time").default(0),
  distance: decimal("distance", { precision: 10, scale: 2 }),
  platform: varchar("platform", { length: 10 }),
  dayOfJourney: integer("day_of_journey").default(1),
}, (table) => ({
  trainIdx: index("idx_schedule_train").on(table.trainID),
  stationIdx: index("idx_schedule_station").on(table.stationID),
  uniqueTrainStationSeq: uniqueIndex("unique_train_station_sequence").on(table.trainID, table.stationID, table.stopSequence),
}));

export const trainClasses = pgTable("train_classes", {
  classID: integer("class_id").primaryKey().generatedByDefaultAsIdentity(),
  classCode: varchar("class_code", { length: 10 }).unique().notNull(),
  className: varchar("class_name", { length: 50 }).notNull(),
  description: text("description"),
  isAC: boolean("is_ac").default(false),
  hasBerth: boolean("has_berth").default(true),
  seatsPerCoach: integer("seats_per_coach").default(72),
  displayOrder: integer("display_order").default(0),
});

export const trainCoaches = pgTable("train_coaches", {
  coachID: integer("coach_id").primaryKey().generatedByDefaultAsIdentity(),
  trainID: integer("train_id").references(() => trains.trainID).notNull(),
  classID: integer("class_id").references(() => trainClasses.classID).notNull(),
  coachPosition: integer("coach_position").notNull(),
  coachDesignation: varchar("coach_designation", { length: 10 }),
  seatCapacity: integer("seat_capacity").notNull(),
  isActive: boolean("is_active").default(true),
}, (table) => ({
  trainClassIdx: index("idx_coaches_train_class").on(table.trainID, table.classID),
  uniqueTrainCoach: uniqueIndex("unique_train_coach").on(table.trainID, table.coachDesignation),
}));

export const trainSeats = pgTable("train_seats", {
  seatID: bigint("seat_id", { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
  coachID: integer("coach_id").references(() => trainCoaches.coachID).notNull(),
  seatNumber: varchar("seat_number", { length: 10 }).notNull(),
  seatType: seatTypeEnum("seat_type").notNull(),
  isWindowSeat: boolean("is_window_seat").default(false),
  isActive: boolean("is_active").default(true),
}, (table) => ({
  coachIdx: index("idx_seats_coach").on(table.coachID),
  uniqueCoachSeat: uniqueIndex("unique_coach_seat").on(table.coachID, table.seatNumber),
}));

export const seatLocks = pgTable("seat_locks", {
  lockID: varchar("lock_id", { length: 50 }).primaryKey(),
  seatID: bigint("seat_id", { mode: 'number' }).references(() => trainSeats.seatID).notNull(),
  trainID: integer("train_id").references(() => trains.trainID).notNull(),
  journeyDate: date("journey_date").notNull(),
  userID: bigint("user_id", { mode: 'number' }).references(() => users.userID).notNull(),
  lockedAt: timestamp("locked_at").defaultNow(),
  expiresAt: timestamp("expires_at").notNull(),
  isActive: boolean("is_active").default(true),
}, (table) => ({
  seatIdx: index("idx_seat_locks_seat").on(table.seatID),
  userIdx: index("idx_seat_locks_user").on(table.userID),
  expiryIdx: index("idx_seat_locks_expiry").on(table.expiresAt),
  uniqueSeatLock: uniqueIndex("unique_active_seat_lock").on(table.seatID, table.trainID, table.journeyDate).where(eq(table.isActive, true)),
}));

export const seatAvailability = pgTable("seat_availability", {
  availabilityID: bigint("availability_id", { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
  trainID: integer("train_id").references(() => trains.trainID).notNull(),
  classID: integer("class_id").references(() => trainClasses.classID).notNull(),
  journeyDate: date("journey_date").notNull(),
  sourceStationID: integer("source_station_id").references(() => stations.stationID).notNull(),
  destinationStationID: integer("destination_station_id").references(() => stations.stationID).notNull(),
  availableSeats: integer("available_seats").notNull().default(0),
  waitingList: integer("waiting_list").default(0),
  rac: integer("rac").default(0),
  lastUpdated: timestamp("last_updated").defaultNow().$onUpdate(() => new Date()),
}, (table) => ({
  trainDateIdx: index("idx_availability_train_date").on(table.trainID, table.journeyDate),
  searchIdx: index("idx_availability_search").on(table.sourceStationID, table.destinationStationID, table.journeyDate),
  uniqueAvailability: uniqueIndex("unique_availability").on(table.trainID, table.classID, table.journeyDate, table.sourceStationID, table.destinationStationID),
}));

// ================================================================
// FARE MANAGEMENT SYSTEM
// ================================================================

export const fareRules = pgTable("fare_rules", {
  fareRuleID: integer("fare_rule_id").primaryKey().generatedByDefaultAsIdentity(),
  trainTypeID: integer("train_type_id").references(() => trainTypes.typeID),
  classID: integer("class_id").references(() => trainClasses.classID),
  baseRate: decimal("base_rate", { precision: 8, scale: 4 }).notNull(),
  minimumFare: decimal("minimum_fare", { precision: 10, scale: 2 }).default('0'),
  reservationCharge: decimal("reservation_charge", { precision: 8, scale: 2 }).default('0'),
  superfastCharge: decimal("superfast_charge", { precision: 8, scale: 2 }).default('0'),
  serviceCharge: decimal("service_charge", { precision: 8, scale: 2 }).default('0'),
  gst: decimal("gst", { precision: 5, scale: 2 }).default('5.0'),
  tatkalCharge: decimal("tatkal_charge", { precision: 8, scale: 2 }).default('0'),
  effectiveDate: date("effective_date").notNull(),
  expiryDate: date("expiry_date"),
}, (table) => ({
  effectiveIdx: index("idx_fare_rules_effective").on(table.effectiveDate, table.expiryDate),
}));

export const trainFares = pgTable("train_fares", {
  fareID: bigint("fare_id", { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
  trainID: integer("train_id").references(() => trains.trainID).notNull(),
  classID: integer("class_id").references(() => trainClasses.classID).notNull(),
  sourceStationID: integer("source_station_id").references(() => stations.stationID).notNull(),
  destinationStationID: integer("destination_station_id").references(() => stations.stationID).notNull(),
  distance: decimal("distance", { precision: 10, scale: 2 }).notNull(),
  baseFare: decimal("base_fare", { precision: 10, scale: 2 }).notNull(),
  reservationCharge: decimal("reservation_charge", { precision: 8, scale: 2 }).default('0'),
  superfastCharge: decimal("superfast_charge", { precision: 8, scale: 2 }).default('0'),
  serviceCharge: decimal("service_charge", { precision: 8, scale: 2 }).default('0'),
  gst: decimal("gst", { precision: 8, scale: 2 }).default('0'),
  totalFare: decimal("total_fare", { precision: 10, scale: 2 }).notNull(),
  tatkalFare: decimal("tatkal_fare", { precision: 10, scale: 2 }).default('0'),
  lastUpdated: timestamp("last_updated").defaultNow().$onUpdate(() => new Date()),
}, (table) => ({
  trainClassIdx: index("idx_fares_train_class").on(table.trainID, table.classID),
  stationsIdx: index("idx_fares_stations").on(table.sourceStationID, table.destinationStationID),
  uniqueTrainFare: uniqueIndex("unique_train_fare").on(table.trainID, table.classID, table.sourceStationID, table.destinationStationID),
}));

// ================================================================
// BOOKING MANAGEMENT SYSTEM
// ================================================================

export const quotaTypes = pgTable("quota_types", {
  quotaID: integer("quota_id").primaryKey().generatedByDefaultAsIdentity(),
  quotaCode: varchar("quota_code", { length: 10 }).unique().notNull(),
  quotaName: varchar("quota_name", { length: 100 }).notNull(),
  description: text("description"),
  percentageAllocation: decimal("percentage_allocation", { precision: 5, scale: 2 }),
  isActive: boolean("is_active").default(true),
});

export const bookings = pgTable("bookings", {
  bookingID: bigint("booking_id", { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
  pnrNumber: varchar("pnr_number", { length: 10 }).unique().notNull(),
  userID: bigint("user_id", { mode: 'number' }).references(() => users.userID).notNull(),
  trainID: integer("train_id").references(() => trains.trainID).notNull(),
  classID: integer("class_id").references(() => trainClasses.classID).notNull(),
  sourceStationID: integer("source_station_id").references(() => stations.stationID).notNull(),
  destinationStationID: integer("destination_station_id").references(() => stations.stationID).notNull(),
  journeyDate: date("journey_date").notNull(),
  bookingDate: timestamp("booking_date").defaultNow(),
  bookingStatus: bookingStatusEnum("booking_status").notNull(),
  quotaID: integer("quota_id").references(() => quotaTypes.quotaID),
  totalPassengers: integer("total_passengers").notNull(),
  totalAmount: decimal("total_amount", { precision: 12, scale: 2 }).notNull(),
  paymentStatus: paymentStatusEnum("payment_status").default('Pending'),
  bookingChannel: bookingChannelEnum("booking_channel").default('Website'),
  isTatkalBooking: boolean("is_tatkal_booking").default(false),
  chartPreparedAt: timestamp("chart_prepared_at"),
  cancellationDate: timestamp("cancellation_date"),
  refundAmount: decimal("refund_amount", { precision: 12, scale: 2 }).default('0'),
}, (table) => ({
  pnrIdx: index("idx_bookings_pnr").on(table.pnrNumber),
  userIdx: index("idx_bookings_user").on(table.userID),
  trainDateIdx: index("idx_bookings_train_date").on(table.trainID, table.journeyDate),
  statusIdx: index("idx_bookings_status").on(table.bookingStatus),
  journeyIdx: index("idx_bookings_journey").on(table.sourceStationID, table.destinationStationID, table.journeyDate),
}));

export const passengers = pgTable("passengers", {
  passengerID: bigint("passenger_id", { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
  bookingID: bigint("booking_id", { mode: 'number' }).references(() => bookings.bookingID, { onDelete: 'cascade' }).notNull(),
  passengerName: varchar("passenger_name", { length: 255 }).notNull(),
  age: integer("age").notNull(),
  gender: genderEnum("gender").notNull(),
  berthPreference: berthPreferenceEnum("berth_preference").default('No_Preference'),
  seatID: bigint("seat_id", { mode: 'number' }).references(() => trainSeats.seatID),
  coachDesignation: varchar("coach_designation", { length: 10 }),
  seatNumber: varchar("seat_number", { length: 10 }),
  currentStatus: currentStatusEnum("current_status").notNull(),
  waitingListPosition: integer("waiting_list_position"),
  racPosition: integer("rac_position"),
  passengerIDType: passengerIdTypeEnum("passenger_id_type"),
  passengerIDNumber: varchar("passenger_id_number", { length: 50 }),
  isSeniorCitizen: boolean("is_senior_citizen").default(false),
  mealPreference: mealPreferenceEnum("meal_preference").default('None'),
}, (table) => ({
  bookingIdx: index("idx_passengers_booking").on(table.bookingID),
  statusIdx: index("idx_passengers_status").on(table.currentStatus),
}));

// ================================================================
// PAYMENT MANAGEMENT SYSTEM
// ================================================================

export const paymentMethods = pgTable("payment_methods", {
  methodID: integer("method_id").primaryKey().generatedByDefaultAsIdentity(),
  methodCode: varchar("method_code", { length: 20 }).unique().notNull(),
  methodName: varchar("method_name", { length: 100 }).notNull(),
  isActive: boolean("is_active").default(true),
  processingCharge: decimal("processing_charge", { precision: 8, scale: 2 }).default('0'),
  minAmount: decimal("min_amount", { precision: 10, scale: 2 }).default('0'),
  maxAmount: decimal("max_amount", { precision: 10, scale: 2 }).default('50000'),
});

export const payments = pgTable("payments", {
  paymentID: bigint("payment_id", { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
  bookingID: bigint("booking_id", { mode: 'number' }).references(() => bookings.bookingID).notNull(),
  userID: bigint("user_id", { mode: 'number' }).references(() => users.userID).notNull(),
  paymentMethodID: integer("payment_method_id").references(() => paymentMethods.methodID),
  transactionID: varchar("transaction_id", { length: 100 }).unique(),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  processingFee: decimal("processing_fee", { precision: 8, scale: 2 }).default('0'),
  gstAmount: decimal("gst_amount", { precision: 8, scale: 2 }).default('0'),
  totalAmount: decimal("total_amount", { precision: 12, scale: 2 }).notNull(),
  paymentGateway: varchar("payment_gateway", { length: 50 }),
  gatewayTransactionID: varchar("gateway_transaction_id", { length: 100 }),
  paymentDate: timestamp("payment_date").defaultNow(),
  paymentStatus: paymentStatusEnum("payment_status").default('Pending'),
  failureReason: text("failure_reason"),
  refundInitiatedAt: timestamp("refund_initiated_at"),
  refundCompletedAt: timestamp("refund_completed_at"),
  refundAmount: decimal("refund_amount", { precision: 12, scale: 2 }).default('0'),
}, (table) => ({
  bookingIdx: index("idx_payments_booking").on(table.bookingID),
  userIdx: index("idx_payments_user").on(table.userID),
  statusIdx: index("idx_payments_status").on(table.paymentStatus),
  transactionIdx: index("idx_payments_transaction").on(table.transactionID),
}));

// ================================================================
// E-CATERING SYSTEM
// ================================================================

export const eCateringVendors = pgTable("ecatering_vendors", {
  vendorID: integer("vendor_id").primaryKey().generatedByDefaultAsIdentity(),
  vendorCode: varchar("vendor_code", { length: 20 }).unique().notNull(),
  vendorName: varchar("vendor_name", { length: 255 }).notNull(),
  contactPersonName: varchar("contact_person_name", { length: 255 }),
  contactEmail: varchar("contact_email", { length: 255 }),
  contactPhone: varchar("contact_phone", { length: 15 }),
  alternatePhone: varchar("alternate_phone", { length: 15 }),
  address: text("address").notNull(),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 100 }),
  pinCode: varchar("pin_code", { length: 10 }),
  businessType: varchar("business_type", { length: 50 }).default('Restaurant'),
  licenseNumber: varchar("license_number", { length: 50 }),
  fssaiLicense: varchar("fssai_license", { length: 50 }).notNull(),
  gstNumber: varchar("gst_number", { length: 15 }).notNull(),
  panNumber: varchar("pan_number", { length: 10 }),
  bankAccountNumber: varchar("bank_account_number", { length: 20 }),
  ifscCode: varchar("ifsc_code", { length: 11 }),
  upiId: varchar("upi_id", { length: 100 }),
  serviceRadius: integer("service_radius").default(5),
  deliveryFee: decimal("delivery_fee", { precision: 8, scale: 2 }).default('0'),
  minOrderAmount: decimal("min_order_amount", { precision: 8, scale: 2 }).default('0'),
  maxOrderAmount: decimal("max_order_amount", { precision: 10, scale: 2 }).default('5000'),
  rdsBalance: decimal("rds_balance", { precision: 12, scale: 2 }).default('0'),
  commissionRate: decimal("commission_rate", { precision: 5, scale: 2 }).default('10.0'),
  rating: decimal("rating", { precision: 3, scale: 2 }).default('0'),
  totalOrders: integer("total_orders").default(0),
  isActive: boolean("is_active").default(true),
  isVerified: boolean("is_verified").default(false),
  registrationDate: timestamp("registration_date").defaultNow(),
  verificationDate: timestamp("verification_date"),
  lastActiveDate: timestamp("last_active_date").defaultNow(),
});

export const stationVendorMapping = pgTable("station_vendor_mapping", {
  mappingID: integer("mapping_id").primaryKey().generatedByDefaultAsIdentity(),
  stationID: integer("station_id").references(() => stations.stationID).notNull(),
  vendorID: integer("vendor_id").references(() => eCateringVendors.vendorID).notNull(),
  serviceType: varchar("service_type", { length: 20 }).default('Both'),
  serviceStartTime: time("service_start_time").default('06:00:00'),
  serviceEndTime: time("service_end_time").default('23:00:00'),
  averagePreparationTime: integer("average_preparation_time").default(30),
  maxDeliveryTime: integer("max_delivery_time").default(60),
  isActive: boolean("is_active").default(true),
  activationDate: date("activation_date"),
  deactivationDate: date("deactivation_date"),
}, (table) => ({
  stationIdx: index("idx_station_vendor_station").on(table.stationID),
  vendorIdx: index("idx_station_vendor_vendor").on(table.vendorID),
  uniqueStationVendor: uniqueIndex("unique_station_vendor").on(table.stationID, table.vendorID),
}));

export const foodCategories = pgTable("food_categories", {
  categoryID: integer("category_id").primaryKey().generatedByDefaultAsIdentity(),
  categoryName: varchar("category_name", { length: 100 }).notNull(),
  categoryNameHindi: varchar("category_name_hindi", { length: 200 }),
  description: text("description"),
  imageURL: varchar("image_url", { length: 255 }),
  displayOrder: integer("display_order").default(0),
  isActive: boolean("is_active").default(true),
});

export const menuItems = pgTable("menu_items", {
  itemID: integer("item_id").primaryKey().generatedByDefaultAsIdentity(),
  vendorID: integer("vendor_id").references(() => eCateringVendors.vendorID, { onDelete: 'cascade' }).notNull(),
  categoryID: integer("category_id").references(() => foodCategories.categoryID).notNull(),
  itemCode: varchar("item_code", { length: 50 }),
  itemName: varchar("item_name", { length: 255 }).notNull(),
  itemNameHindi: varchar("item_name_hindi", { length: 500 }),
  description: text("description"),
  shortDescription: varchar("short_description", { length: 500 }),
  price: decimal("price", { precision: 8, scale: 2 }).notNull(),
  discountedPrice: decimal("discounted_price", { precision: 8, scale: 2 }),
  imageURL: varchar("image_url", { length: 255 }),
  isVegetarian: boolean("is_vegetarian").default(true),
  isJain: boolean("is_jain").default(false),
  isVegan: boolean("is_vegan").default(false),
  isGlutenFree: boolean("is_gluten_free").default(false),
  containsNuts: boolean("contains_nuts").default(false),
  spiceLevel: varchar("spice_level", { length: 20 }).default('Medium'),
  ingredients: text("ingredients"),
  nutritionalInfo: json("nutritional_info"),
  calorieCount: integer("calorie_count"),
  preparationTime: integer("preparation_time").default(20),
  servingSize: varchar("serving_size", { length: 100 }),
  cuisineType: varchar("cuisine_type", { length: 100 }),
  mealType: varchar("meal_type", { length: 20 }).default('Lunch'),
  isCombo: boolean("is_combo").default(false),
  isCustomizable: boolean("is_customizable").default(false),
  isAvailable: boolean("is_available").default(true),
  dailyLimit: integer("daily_limit"),
  soldToday: integer("sold_today").default(0),
  rating: decimal("rating", { precision: 3, scale: 2 }).default('0'),
  reviewCount: integer("review_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()),
}, (table) => ({
  vendorIdx: index("idx_menu_items_vendor").on(table.vendorID),
  categoryIdx: index("idx_menu_items_category").on(table.categoryID),
  typeIdx: index("idx_menu_items_type").on(table.isVegetarian, table.mealType),
  availableIdx: index("idx_menu_items_available").on(table.isAvailable),
}));

export const eCateringOrders = pgTable("ecatering_orders", {
  orderID: bigint("order_id", { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
  orderNumber: varchar("order_number", { length: 20 }).unique().notNull(),
  userID: bigint("user_id", { mode: 'number' }).references(() => users.userID).notNull(),
  bookingID: bigint("booking_id", { mode: 'number' }).references(() => bookings.bookingID),
  pnrNumber: varchar("pnr_number", { length: 10 }),
  vendorID: integer("vendor_id").references(() => eCateringVendors.vendorID).notNull(),
  stationID: integer("station_id").references(() => stations.stationID).notNull(),
  trainID: integer("train_id").references(() => trains.trainID),
  coachNumber: varchar("coach_number", { length: 10 }),
  seatNumber: varchar("seat_number", { length: 10 }),
  passengerName: varchar("passenger_name", { length: 255 }),
  passengerPhone: varchar("passenger_phone", { length: 15 }),
  orderType: orderTypeEnum("order_type").default('Delivery'),
  orderDate: timestamp("order_date").defaultNow(),
  deliveryDate: timestamp("delivery_date").notNull(),
  deliveryTime: time("delivery_time"),
  itemTotal: decimal("item_total", { precision: 10, scale: 2 }).notNull(),
  deliveryCharges: decimal("delivery_charges", { precision: 8, scale: 2 }).default('0'),
  packagingCharges: decimal("packaging_charges", { precision: 8, scale: 2 }).default('0'),
  gstAmount: decimal("gst_amount", { precision: 8, scale: 2 }).default('0'),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  orderStatus: orderStatusEnum("order_status").default('Placed'),
  paymentStatus: paymentStatusEnum("payment_status").default('Pending'),
  paymentMethod: varchar("payment_method", { length: 20 }).default('Online'),
  specialInstructions: text("special_instructions"),
  deliveryInstructions: text("delivery_instructions"),
  cancelReason: text("cancel_reason"),
  deliveryPersonName: varchar("delivery_person_name", { length: 255 }),
  deliveryPersonPhone: varchar("delivery_person_phone", { length: 15 }),
  estimatedDeliveryTime: timestamp("estimated_delivery_time"),
  actualDeliveryTime: timestamp("actual_delivery_time"),
  isRatedByCustomer: boolean("is_rated_by_customer").default(false),
  customerRating: decimal("customer_rating", { precision: 3, scale: 2 }),
  customerReview: text("customer_review"),
}, (table) => ({
  userIdx: index("idx_ecatering_orders_user").on(table.userID),
  vendorIdx: index("idx_ecatering_orders_vendor").on(table.vendorID),
  pnrIdx: index("idx_ecatering_orders_pnr").on(table.pnrNumber),
  stationDateIdx: index("idx_ecatering_orders_station_date").on(table.stationID, table.deliveryDate),
  statusIdx: index("idx_ecatering_orders_status").on(table.orderStatus),
}));

export const eCateringOrderItems = pgTable("ecatering_order_items", {
  orderItemID: bigint("order_item_id", { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
  orderID: bigint("order_id", { mode: 'number' }).references(() => eCateringOrders.orderID, { onDelete: 'cascade' }).notNull(),
  itemID: integer("item_id").references(() => menuItems.itemID).notNull(),
  itemName: varchar("item_name", { length: 255 }).notNull(),
  quantity: integer("quantity").notNull().default(1),
  unitPrice: decimal("unit_price", { precision: 8, scale: 2 }).notNull(),
  discountAmount: decimal("discount_amount", { precision: 8, scale: 2 }).default('0'),
  itemTotal: decimal("item_total", { precision: 10, scale: 2 }).notNull(),
  specialInstructions: text("special_instructions"),
  customizations: json("customizations"),
}, (table) => ({
  orderIdx: index("idx_order_items_order").on(table.orderID),
}));

// ================================================================
// HOTEL BOOKING SYSTEM
// ================================================================

export const hotelCategories = pgTable("hotel_categories", {
  categoryID: integer("category_id").primaryKey().generatedByDefaultAsIdentity(),
  categoryName: varchar("category_name", { length: 50 }).notNull(),
  starRating: integer("star_rating"),
  description: text("description"),
  isActive: boolean("is_active").default(true),
});

export const hotels = pgTable("hotels", {
  hotelID: integer("hotel_id").primaryKey().generatedByDefaultAsIdentity(),
  hotelCode: varchar("hotel_code", { length: 20 }).unique().notNull(),
  hotelName: varchar("hotel_name", { length: 255 }).notNull(),
  chainName: varchar("chain_name", { length: 255 }),
  categoryID: integer("category_id").references(() => hotelCategories.categoryID),
  hotelType: varchar("hotel_type", { length: 50 }).default('Private_Hotel'),
  address: text("address").notNull(),
  city: varchar("city", { length: 100 }).notNull(),
  state: varchar("state", { length: 100 }).notNull(),
  pinCode: varchar("pin_code", { length: 10 }),
  country: varchar("country", { length: 100 }).default('India'),
  stationID: integer("station_id").references(() => stations.stationID),
  distanceFromStation: decimal("distance_from_station", { precision: 5, scale: 2 }),
  latitude: decimal("latitude", { precision: 10, scale: 8 }),
  longitude: decimal("longitude", { precision: 11, scale: 8 }),
  contactPhone: varchar("contact_phone", { length: 15 }),
  contactEmail: varchar("contact_email", { length: 255 }),
  checkInTime: time("check_in_time").default('14:00:00'),
  checkOutTime: time("check_out_time").default('12:00:00'),
  description: text("description"),
  shortDescription: varchar("short_description", { length: 500 }),
  amenities: json("amenities"),
  images: json("images"),
  rating: decimal("rating", { precision: 3, scale: 2 }).default('0'),
  reviewCount: integer("review_count").default(0),
  totalRooms: integer("total_rooms").notNull(),
  licenseNumber: varchar("license_number", { length: 50 }),
  gstNumber: varchar("gst_number", { length: 15 }),
  isActive: boolean("is_active").default(true),
  isVerified: boolean("is_verified").default(false),
  registrationDate: timestamp("registration_date").defaultNow(),
  verificationDate: timestamp("verification_date"),
}, (table) => ({
  cityIdx: index("idx_hotels_city").on(table.city),
  stationIdx: index("idx_hotels_station").on(table.stationID),
  categoryIdx: index("idx_hotels_category").on(table.categoryID),
}));

export const roomTypes = pgTable("room_types", {
  roomTypeID: integer("room_type_id").primaryKey().generatedByDefaultAsIdentity(),
  typeCode: varchar("type_code", { length: 10 }).unique().notNull(),
  typeName: varchar("type_name", { length: 100 }).notNull(),
  description: text("description"),
  maxOccupancy: integer("max_occupancy").notNull().default(2),
  standardOccupancy: integer("standard_occupancy").default(2),
  bedConfiguration: varchar("bed_configuration", { length: 100 }),
  roomSize: decimal("room_size", { precision: 8, scale: 2 }),
  amenities: json("amenities"),
  basePrice: decimal("base_price", { precision: 10, scale: 2 }),
  isActive: boolean("is_active").default(true),
});

export const hotelRooms = pgTable("hotel_rooms", {
  roomID: integer("room_id").primaryKey().generatedByDefaultAsIdentity(),
  hotelID: integer("hotel_id").references(() => hotels.hotelID).notNull(),
  roomTypeID: integer("room_type_id").references(() => roomTypes.roomTypeID).notNull(),
  roomNumber: varchar("room_number", { length: 20 }).notNull(),
  floor: integer("floor"),
  wing: varchar("wing", { length: 50 }),
  basePricePerNight: decimal("base_price_per_night", { precision: 10, scale: 2 }).notNull(),
  weekendPricePerNight: decimal("weekend_price_per_night", { precision: 10, scale: 2 }),
  currentStatus: varchar("current_status", { length: 20 }).default('Available'),
  lastMaintenanceDate: date("last_maintenance_date"),
  nextMaintenanceDate: date("next_maintenance_date"),
  roomFeatures: json("room_features"),
  isActive: boolean("is_active").default(true),
}, (table) => ({
  hotelTypeIdx: index("idx_rooms_hotel_type").on(table.hotelID, table.roomTypeID),
  statusIdx: index("idx_rooms_status").on(table.currentStatus),
  uniqueHotelRoom: uniqueIndex("unique_hotel_room").on(table.hotelID, table.roomNumber),
}));

export const hotelBookings = pgTable("hotel_bookings", {
  hotelBookingID: bigint("hotel_booking_id", { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
  bookingReference: varchar("booking_reference", { length: 20 }).unique().notNull(),
  userID: bigint("user_id", { mode: 'number' }).references(() => users.userID).notNull(),
  hotelID: integer("hotel_id").references(() => hotels.hotelID).notNull(),
  roomTypeID: integer("room_type_id").references(() => roomTypes.roomTypeID).notNull(),
  checkInDate: date("check_in_date").notNull(),
  checkOutDate: date("check_out_date").notNull(),
  numberOfNights: integer("number_of_nights").notNull(),
  numberOfRooms: integer("number_of_rooms").default(1),
  adults: integer("adults").notNull().default(1),
  children: integer("children").default(0),
  childrenAges: json("children_ages"),
  roomRate: decimal("room_rate", { precision: 10, scale: 2 }).notNull(),
  totalRoomCharges: decimal("total_room_charges", { precision: 12, scale: 2 }).notNull(),
  extraCharges: decimal("extra_charges", { precision: 10, scale: 2 }).default('0'),
  taxAmount: decimal("tax_amount", { precision: 10, scale: 2 }).notNull(),
  totalAmount: decimal("total_amount", { precision: 12, scale: 2 }).notNull(),
  bookingDate: timestamp("booking_date").defaultNow(),
  bookingStatus: hotelBookingStatusEnum("booking_status").default('Confirmed'),
  paymentStatus: paymentStatusEnum("payment_status").default('Pending'),
  bookingChannel: bookingChannelEnum("booking_channel").default('Website'),
  specialRequests: text("special_requests"),
  cancellationDate: timestamp("cancellation_date"),
  checkInTime: timestamp("check_in_time"),
  checkOutTime: timestamp("check_out_time"),
  noShowDate: timestamp("no_show_date"),
  isRatedByGuest: boolean("is_rated_by_guest").default(false),
  guestRating: decimal("guest_rating", { precision: 3, scale: 2 }),
  guestReview: text("guest_review"),
}, (table) => ({
  userIdx: index("idx_hotel_bookings_user").on(table.userID),
  hotelIdx: index("idx_hotel_bookings_hotel").on(table.hotelID),
  checkinIdx: index("idx_hotel_bookings_checkin").on(table.checkInDate),
  statusIdx: index("idx_hotel_bookings_status").on(table.bookingStatus),
}));

// ================================================================
// ADDITIONAL SERVICES: MEALS AND PACKAGES
// ================================================================

export const meals = pgTable("meals", {
  mealID: varchar("meal_id", { length: 20 }).primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  category: varchar("category", { length: 50 }).notNull(),
  isAvailable: boolean("is_available").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()),
}, (table) => ({
  categoryIdx: index("idx_meals_category").on(table.category),
}));

export const packages = pgTable("packages", {
  packageID: varchar("package_id", { length: 20 }).primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  image: varchar("image", { length: 255 }),
  price: decimal("price", { precision: 12, scale: 2 }).notNull(),
  duration: varchar("duration", { length: 50 }),
  type: varchar("type", { length: 50 }),
  isAvailable: boolean("is_available").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()),
}, (table) => ({
  typeIdx: index("idx_packages_type").on(table.type),
}));

// ================================================================
// SYSTEM CONFIGURATION
// ================================================================

export const systemConfigurations = pgTable("system_configurations", {
  configID: bigint("config_id", { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
  configKey: varchar("config_key", { length: 100 }).unique().notNull(),
  configValue: text("config_value").notNull(),
  configType: varchar("config_type", { length: 20 }).notNull().default('string'), // string, number, boolean, json
  description: text("description"),
  isEditable: boolean("is_editable").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()),
}, (table) => ({
  keyIdx: index("idx_system_config_key").on(table.configKey),
  typeIdx: index("idx_system_config_type").on(table.configType),
}));

// ================================================================
// VALIDATION SCHEMAS AND TYPES
// ================================================================

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  email: true,
  passwordHash: true,
  salt: true,
  phoneNumber: true,
  firstName: true,
  lastName: true,
});

export const insertStationSchema = createInsertSchema(stations);
export const insertTrainSchema = createInsertSchema(trains);
export const insertBookingSchema = createInsertSchema(bookings);
export const insertHotelSchema = createInsertSchema(hotels);
export const insertMenuItemSchema = createInsertSchema(menuItems);
export const insertECateringOrderSchema = createInsertSchema(eCateringOrders);
export const insertMealSchema = createInsertSchema(meals);
export const insertPackageSchema = createInsertSchema(packages);

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Station = typeof stations.$inferSelect;
export type Train = typeof trains.$inferSelect;
export type TrainClass = typeof trainClasses.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type Passenger = typeof passengers.$inferSelect;
export type Hotel = typeof hotels.$inferSelect;
export type MenuItem = typeof menuItems.$inferSelect;
export type ECateringOrder = typeof eCateringOrders.$inferSelect;
export type HotelBooking = typeof hotelBookings.$inferSelect;
export type Meal = typeof meals.$inferSelect;
export type Package = typeof packages.$inferSelect;
export type SystemConfiguration = typeof systemConfigurations.$inferSelect;
