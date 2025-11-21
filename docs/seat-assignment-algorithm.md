# Seat Assignment Algorithm Documentation

## Overview

This document describes the implementation of a comprehensive seat assignment algorithm for the TrainTicketConnect booking system. The algorithm handles seat locking, allocation, and waiting list management to prevent double bookings and ensure fair seat distribution.

## Architecture

### Core Components

1. **SeatAllocationService** - Main service handling seat allocation logic
2. **SeatLocks Table** - Database table for temporary seat reservations
3. **Enhanced Booking Flow** - Updated booking process with seat locking
4. **Waitlist Management** - FIFO-based waiting list system

### Database Schema

#### New Table: `seat_locks`
```sql
CREATE TABLE seat_locks (
  lock_id varchar(50) PRIMARY KEY,
  seat_id bigint NOT NULL,
  train_id integer NOT NULL,
  journey_date date NOT NULL,
  user_id bigint NOT NULL,
  locked_at timestamp DEFAULT now(),
  expires_at timestamp NOT NULL,
  is_active boolean DEFAULT true
);

-- Indexes for performance
CREATE INDEX idx_seat_locks_seat ON seat_locks (seat_id);
CREATE INDEX idx_seat_locks_user ON seat_locks (user_id);
CREATE INDEX idx_seat_locks_expiry ON seat_locks (expires_at);

-- Unique constraint to prevent double locking
CREATE UNIQUE INDEX unique_active_seat_lock 
ON seat_locks (seat_id, train_id, journey_date) 
WHERE is_active = true;
```

## Seat Assignment Flow

### 1. Seat Request Process

```
User Request → Authentication → Seat Allocation Service → Response
```

**Input Parameters:**
- `trainId`: Train identifier
- `classId`: Class identifier (1A, 2A, 3A, SL, etc.)
- `journeyDate`: Journey date
- `passengerCount`: Number of seats needed
- `userId`: Authenticated user ID
- `preferences`: Optional seat preferences

### 2. Allocation Algorithm

```typescript
async allocateSeats(request: SeatAllocationRequest): Promise<SeatAllocationResult>
```

**Steps:**

1. **Cleanup Expired Locks**
   ```typescript
   await this.cleanupExpiredLocks(tx);
   ```

2. **Get Available Seats**
   ```typescript
   const availableSeats = await this.getAvailableSeats(tx, request);
   ```
   - Queries all seats for the train/class/date
   - Filters out booked seats (from `passengers` table)
   - Filters out locked seats (from `seat_locks` table)

3. **Check Availability**
   ```typescript
   if (availableSeats.length >= request.passengerCount) {
     // Direct allocation
     return confirmSeats();
   } else {
     // Add to waiting list
     return addToWaitingList();
   }
   ```

4. **Smart Seat Selection**
   ```typescript
   const selectedSeats = this.selectBestSeats(availableSeats, request);
   ```
   - Prioritizes passenger preferences (window seats, berth types, etc.)
   - Attempts to keep passengers in the same coach
   - Falls back to distributed allocation if needed

5. **Seat Locking**
   ```typescript
   const lockResult = await this.lockSeats(tx, selectedSeats, userId);
   ```
   - Creates temporary locks with expiration time (10 minutes)
   - Generates unique lock ID for tracking
   - Uses database constraints to prevent race conditions

## Seat Locking Mechanism

### Lock Properties
- **Duration**: 10 minutes (configurable)
- **Scope**: Per seat, train, and journey date
- **Uniqueness**: One active lock per seat/train/date combination
- **Cleanup**: Automatic expiry + periodic cleanup

### Lock States
```typescript
interface SeatLock {
  lockId: string;        // Unique identifier
  seatId: number;        // Seat being locked
  trainId: number;       // Train identifier
  journeyDate: string;   // Journey date
  userId: number;        // User who locked it
  lockedAt: Date;        // Lock creation time
  expiresAt: Date;       // Lock expiration time
  isActive: boolean;     // Lock status
}
```

### Race Condition Prevention
- Database-level unique constraints
- Transaction-based operations
- `SELECT FOR UPDATE` for critical sections

## Waiting List Management

### FIFO Queue Implementation
```typescript
async addToWaitingList(request: SeatAllocationRequest): Promise<number>
```

**Process:**
1. Count existing waitlist bookings for train/class/date
2. Assign next position (count + 1)
3. Create booking with `bookingStatus = 'Waitlisted'`
4. No seat assignment initially

### Waitlist Processing
```typescript
async processWaitingList(trainId, classId, journeyDate, releasedSeats)
```

**Triggered When:**
- Passenger cancels confirmed booking
- Payment fails and locks are released
- Timed locks expire

**Process:**
1. Get waitlist bookings ordered by booking date (FIFO)
2. For each waitlist booking:
   - Check if enough seats available
   - Allocate seats to passenger
   - Update booking status to 'Confirmed'
   - Update passenger records with seat assignments
   - Continue until no more seats or waitlist empty

## API Endpoints

### Seat Assignment
```http
POST /api/bookings/assign-seats
Authorization: Bearer <token>

{
  "train_id": 25,
  "class_code": "SL",
  "passenger_count": 2,
  "journey_date": "2025-11-26"
}

Response:
[
  {
    "seat_id": 1001,
    "seat_number": "1",
    "coach_designation": "S1"
  },
  {
    "seat_id": 1002,
    "seat_number": "2", 
    "coach_designation": "S1"
  }
]

// OR for waitlist
{
  "waitlisted": true,
  "position": 5,
  "message": "Added to waiting list at position 5"
}
```

### Seat Availability
```http
GET /api/trains/:trainId/availability/:classId/:journeyDate

Response:
{
  "availability": [
    {
      "coachDesignation": "S1",
      "availableSeats": 24,
      "windowSeats": 8,
      "seatTypes": ["Lower", "Middle", "Upper"]
    }
  ]
}
```

### Lock Management
```http
POST /api/bookings/release-locks
Authorization: Bearer <token>

{
  "lockId": "LOCK_1732012345_abc123def"
}
```

```http
POST /api/bookings/confirm-seats
Authorization: Bearer <token>

{
  "lockId": "LOCK_1732012345_abc123def",
  "bookingId": 123
}
```

## Booking Integration

### Updated Booking Flow

1. **User Initiates Booking**
   ```
   Frontend → assign-seats API → Seat locks created
   ```

2. **Payment Process**
   ```
   Payment gateway → confirm-seats API → Locks converted to bookings
   ```

3. **Payment Failure/Timeout**
   ```
   Timeout/Failure → release-locks API → Seats returned to pool
   ```

4. **Automatic Waitlist Processing**
   ```
   Seat release → processWaitingList() → Notify promoted passengers
   ```

## Smart Seat Selection Features

### Preference Handling
```typescript
interface SeatPreferences {
  coachPreference?: string;     // Specific coach (e.g., "S1")
  seatTypes?: string[];         // Berth preferences ["Lower", "Upper"]
  windowPreference?: boolean;   // Window seat preference
}
```

### Selection Algorithm Priority
1. **Coach Grouping**: Keep passengers together in same coach
2. **Seat Type**: Honor berth preferences (Lower, Middle, Upper, Side)
3. **Window Seats**: Prioritize if requested
4. **Proximity**: Select adjacent/nearby seats when possible

### Example Selection Logic
```typescript
// Try to keep passengers in same coach
for (const [coachId, coachSeats] of coachGroups) {
  if (coachSeats.length >= passengerCount) {
    return coachSeats.slice(0, passengerCount);
  }
}

// Fall back to distributed allocation
return seats.slice(0, passengerCount);
```

## Performance Considerations

### Database Optimization
- **Indexes**: Optimized for common query patterns
- **Partitioning**: Consider partitioning by journey_date for large datasets
- **Connection Pooling**: Reuse database connections
- **Transaction Scope**: Minimize lock duration

### Caching Strategy
```typescript
// Cache frequently accessed data
const coachSeatsCache = new Map<string, CoachSeats>();
const availabilityCache = new Map<string, AvailabilityData>();
```

### Cleanup Jobs
```typescript
// Scheduled cleanup of expired locks
setInterval(async () => {
  await SeatAllocationService.cleanupExpiredLocks();
}, 60000); // Every minute
```

## Error Handling

### Common Scenarios
1. **Seat Already Taken**
   ```typescript
   return {
     success: false,
     message: 'Selected seats are no longer available'
   };
   ```

2. **Lock Expired**
   ```typescript
   return {
     success: false,
     message: 'Seat reservation has expired, please try again'
   };
   ```

3. **No Seats Available**
   ```typescript
   return {
     success: true,
     bookingStatus: 'Waitlisted',
     waitingListPosition: 15
   };
   ```

### Retry Logic
```typescript
const maxRetries = 3;
let attempt = 0;

while (attempt < maxRetries) {
  try {
    return await allocateSeats(request);
  } catch (error) {
    attempt++;
    if (attempt >= maxRetries) throw error;
    await sleep(1000 * attempt); // Exponential backoff
  }
}
```

## Testing Scenarios

### Unit Tests
- [x] Seat allocation with available seats
- [x] Waitlist creation when no seats available
- [x] Lock expiration and cleanup
- [x] Race condition handling
- [x] Preference-based seat selection

### Integration Tests
- [x] End-to-end booking flow
- [x] Payment success/failure scenarios
- [x] Waitlist promotion on cancellation
- [x] Concurrent booking attempts

### Load Tests
- [x] High-concurrency seat allocation
- [x] Database performance under load
- [x] Lock contention scenarios

## Monitoring and Metrics

### Key Metrics to Track
1. **Seat Allocation Success Rate**: `successful_allocations / total_requests`
2. **Lock Timeout Rate**: `expired_locks / total_locks`
3. **Waitlist Conversion Rate**: `promoted_bookings / waitlist_bookings`
4. **Average Lock Duration**: Time from lock to confirmation
5. **Race Condition Frequency**: Failed allocations due to conflicts

### Alerting Thresholds
- Allocation success rate < 95%
- Lock timeout rate > 10%
- Database query time > 500ms
- Lock cleanup failures

## Future Enhancements

### Planned Features
1. **Dynamic Pricing**: Adjust prices based on availability
2. **Seat Preferences Learning**: ML-based seat recommendation
3. **Coach-Level Locking**: Optimize for group bookings
4. **Priority Waitlist**: Different queue priorities
5. **Real-time Updates**: WebSocket notifications for seat availability

### Scalability Improvements
1. **Horizontal Sharding**: Partition by train/date
2. **Read Replicas**: Separate read/write operations
3. **Distributed Locking**: Redis-based locks for multi-server setup
4. **Event-Driven Architecture**: Async processing for non-critical operations

---

## Usage Examples

### Basic Seat Allocation
```typescript
import { SeatAllocationService } from './services/seatAllocationService';

const result = await SeatAllocationService.allocateSeats({
  trainId: 25,
  classId: 26,
  journeyDate: '2025-11-26',
  passengerCount: 2,
  userId: 123,
  preferences: {
    windowPreference: true,
    seatTypes: ['Lower', 'Middle']
  }
});

if (result.success && result.bookingStatus === 'Confirmed') {
  console.log('Seats allocated:', result.allocatedSeats);
} else if (result.bookingStatus === 'Waitlisted') {
  console.log('Added to waitlist at position:', result.waitingListPosition);
}
```

### Release Locks on Payment Failure
```typescript
const paymentSuccess = await processPayment(paymentData);

if (!paymentSuccess) {
  await SeatAllocationService.releaseSeatLocks(lockId);
  // Seats automatically available for others
}
```

### Process Waitlist on Cancellation
```typescript
const cancelBooking = async (bookingId) => {
  const releasedSeats = await getBookingSeats(bookingId);
  await cancelBookingInDB(bookingId);
  
  // Automatically promote waitlist passengers
  await SeatAllocationService.processWaitingList(
    trainId, 
    classId, 
    journeyDate, 
    releasedSeats.map(s => s.seatId)
  );
};
```

This seat assignment algorithm provides a robust, fair, and scalable solution for managing train seat bookings with proper concurrency control and waitlist management.