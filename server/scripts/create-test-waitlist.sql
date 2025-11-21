-- Create a test waitlisted booking and passengers to test the waitlist processor
-- This script creates test data that the waitlist processor can work with

-- Insert a test user if not exists
INSERT INTO users (username, email, "passwordHash", salt, "phoneNumber", "firstName", "isActive") 
VALUES ('testuser', 'test@example.com', 'hash', 'salt', '9876543210', 'Test User', true)
ON CONFLICT (email) DO NOTHING;

-- Get the user ID
WITH test_user AS (
  SELECT "userID" FROM users WHERE email = 'test@example.com' LIMIT 1
),
-- Get a train and class for testing
test_train AS (
  SELECT "trainID" FROM trains LIMIT 1
),
test_class AS (
  SELECT "classID" FROM train_classes WHERE "classCode" = 'SL' LIMIT 1
),
-- Get source and destination stations
test_stations AS (
  SELECT 
    (SELECT "stationID" FROM stations LIMIT 1) as source_id,
    (SELECT "stationID" FROM stations OFFSET 1 LIMIT 1) as dest_id
)
-- Insert a test booking with waitlisted status
INSERT INTO bookings (
  "pnrNumber", 
  "userID", 
  "trainID", 
  "classID", 
  "sourceStationID", 
  "destinationStationID", 
  "journeyDate", 
  "bookingStatus", 
  "totalPassengers", 
  "totalAmount"
)
SELECT 
  'WL' || LPAD((RANDOM() * 10000)::INTEGER::TEXT, 4, '0') || EXTRACT(EPOCH FROM NOW())::INTEGER % 10000,
  test_user."userID",
  test_train."trainID",
  test_class."classID",
  test_stations.source_id,
  test_stations.dest_id,
  CURRENT_DATE + INTERVAL '7 days',
  'Waitlisted',
  2,
  1000.00
FROM test_user, test_train, test_class, test_stations
ON CONFLICT DO NOTHING;

-- Insert waitlisted passengers for the booking
WITH latest_booking AS (
  SELECT "bookingID" FROM bookings 
  WHERE "pnrNumber" LIKE 'WL%' 
  ORDER BY "bookingDate" DESC 
  LIMIT 1
)
INSERT INTO passengers (
  "bookingID",
  "passengerName",
  age,
  gender,
  "berthPreference",
  "currentStatus",
  "waitingListPosition"
)
SELECT 
  latest_booking."bookingID",
  'John Doe',
  30,
  'Male',
  'Lower',
  'Waitlisted',
  1
FROM latest_booking
UNION ALL
SELECT 
  latest_booking."bookingID",
  'Jane Doe',
  28,
  'Female',
  'Upper',
  'Waitlisted',
  2
FROM latest_booking;

SELECT 'Test waitlisted booking and passengers created successfully!' as result;