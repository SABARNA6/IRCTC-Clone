-- SQL script to fix incorrect class IDs in bookings
-- Problem: AC Chair Car bookings use classID 24 (Sleeper) instead of classID 25

-- Step 1: Check current state
SELECT 
  booking_id,
  pnr_number,
  train_id,
  class_id,
  journey_date,
  booking_status
FROM bookings 
WHERE train_id = 25 AND journey_date = '2025-11-27'
ORDER BY booking_id;

-- Step 2: Update AC Chair Car bookings to use correct class ID (25)
UPDATE bookings 
SET class_id = 25
WHERE train_id = 25 
  AND class_id = 24 
  AND journey_date = '2025-11-27'
  AND booking_status = 'Waitlisted'
  AND total_amount BETWEEN 800 AND 900; -- AC Chair Car price range

-- Step 3: Update Executive Chair Car bookings to use correct class ID (27)
UPDATE bookings 
SET class_id = 27
WHERE train_id = 25 
  AND class_id = 24 
  AND journey_date = '2025-11-27'
  AND booking_status = 'Waitlisted'
  AND total_amount BETWEEN 1500 AND 1600; -- Executive Chair Car price range

-- Step 4: Verify updates
SELECT 
  booking_id,
  pnr_number,
  train_id,
  class_id,
  journey_date,
  booking_status,
  total_amount
FROM bookings 
WHERE train_id = 25 AND journey_date = '2025-11-27'
ORDER BY booking_id;