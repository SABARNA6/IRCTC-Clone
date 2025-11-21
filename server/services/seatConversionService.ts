import { db } from '../db';
import { bookings, passengers, trainSeats, seatAvailability } from '../../shared/schema';
import { eq, and, sql } from 'drizzle-orm';

export class SeatConversionService {
  // Process seat conversion after cancellation
  static async processSeatConversion(bookingId: number) {
    try {
      // Get the cancelled booking details
      const booking = await db.select().from(bookings).where(eq(bookings.bookingID, bookingId)).limit(1);
      if (!booking.length || booking[0].bookingStatus !== 'Cancelled') {
        return { success: false, message: 'Booking not found or not cancelled' };
      }

      const b = booking[0];

      // Find passengers with RAC or Waitlisted status for the same train/class/route
      const racPassengers = await db
        .select()
        .from(passengers)
        .where(and(
          eq(passengers.currentStatus, 'RAC'),
          sql`EXISTS (SELECT 1 FROM bookings b2 WHERE b2.booking_id = passengers.booking_id AND b2.train_id = ${b.trainID} AND b2.class_id = ${b.classID} AND b2.source_station_id = ${b.sourceStationID} AND b2.destination_station_id = ${b.destinationStationID})`
        ))
        .orderBy(passengers.racPosition);

      const waitlistedPassengers = await db
        .select()
        .from(passengers)
        .where(and(
          eq(passengers.currentStatus, 'Waitlisted'),
          sql`EXISTS (SELECT 1 FROM bookings b2 WHERE b2.booking_id = passengers.booking_id AND b2.train_id = ${b.trainID} AND b2.class_id = ${b.classID} AND b2.source_station_id = ${b.sourceStationID} AND b2.destination_station_id = ${b.destinationStationID})`
        ))
        .orderBy(passengers.waitingListPosition);

      // Try to assign seats to RAC first, then waitlisted
      const conversions = [];

      for (const passenger of [...racPassengers, ...waitlistedPassengers]) {
        // Find available seats
        const availableSeats = await db
          .select()
          .from(trainSeats)
          .where(and(
            eq(trainSeats.isActive, true),
            sql`NOT EXISTS (SELECT 1 FROM passengers p WHERE p.seat_id = train_seats.seat_id AND p.current_status IN ('Confirmed', 'RAC'))`
          ))
          .limit(1);

        if (availableSeats.length) {
          const seat = availableSeats[0];
          // Update passenger status and assign seat
          await db.update(passengers)
            .set({
              currentStatus: 'Confirmed',
              seatID: seat.seatID,
              coachDesignation: seat.coachID.toString(), // Assuming coach designation from coachID
              seatNumber: seat.seatNumber,
            })
            .where(eq(passengers.passengerID, passenger.passengerID));

          conversions.push({
            passengerId: passenger.passengerID,
            seatId: seat.seatID,
            status: 'Confirmed'
          });

          // Update seat availability
          await db.execute(sql`
            UPDATE seat_availability
            SET available_seats = available_seats - 1
            WHERE train_id = ${b.trainID} AND class_id = ${b.classID} AND journey_date = ${b.journeyDate} AND source_station_id = ${b.sourceStationID} AND destination_station_id = ${b.destinationStationID}
          `);
        }
      }

      return { success: true, conversions };
    } catch (error) {
      console.error('Seat conversion error:', error);
      return { success: false, message: 'Failed to process seat conversion' };
    }
  }

  // Get conversion queue
  static async getConversionQueue() {
    try {
      const queue = await db.execute(sql`
        SELECT p.passenger_id, p.passenger_name, b.pnr_number, p.current_status, p.waiting_list_position, p.rac_position
        FROM passengers p
        JOIN bookings b ON p.booking_id = b.booking_id
        WHERE p.current_status IN ('RAC', 'Waitlisted')
        ORDER BY p.current_status DESC, COALESCE(p.rac_position, p.waiting_list_position)
      `);

      return (queue as any).rows || [];
    } catch (error) {
      console.error('Get conversion queue error:', error);
      return [];
    }
  }
}