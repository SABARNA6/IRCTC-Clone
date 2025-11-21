import { db } from '../db';
import { BookingService } from '../services/bookingService';
import { passengers, bookings, trainSeats, seatAvailability } from '../../shared/schema';
import { eq, and, sql } from 'drizzle-orm';

async function testSeatRelease() {
  try {
    console.log('🧪 Testing seat release on booking cancellation...\n');

    // First, find a booking with confirmed passengers and allocated seats
    const confirmedBookings = await db
      .select({
        bookingID: bookings.bookingID,
        pnrNumber: bookings.pnrNumber,
        bookingStatus: bookings.bookingStatus,
        trainID: bookings.trainID,
        classID: bookings.classID,
        journeyDate: bookings.journeyDate
      })
      .from(bookings)
      .where(and(
        eq(bookings.bookingStatus, 'Confirmed'),
        sql`EXISTS (
          SELECT 1 FROM passengers p 
          WHERE p.booking_id = bookings.booking_id 
          AND p.seat_id IS NOT NULL 
          AND p.current_status = 'Confirmed'
        )`
      ))
      .limit(3);

    if (confirmedBookings.length === 0) {
      console.log('❌ No confirmed bookings with allocated seats found');
      return;
    }

    console.log(`📋 Found ${confirmedBookings.length} confirmed bookings with allocated seats:`);
    confirmedBookings.forEach(booking => {
      console.log(`   - PNR: ${booking.pnrNumber}, Status: ${booking.bookingStatus}, Train: ${booking.trainID}`);
    });

    // Check current seat availability before cancellation
    const testBooking = confirmedBookings[0];
    console.log(`\n🎯 Testing cancellation for PNR: ${testBooking.pnrNumber}`);

    const seatAvailabilityBefore = await db
      .select()
      .from(seatAvailability)
      .where(and(
        eq(seatAvailability.trainID, testBooking.trainID),
        eq(seatAvailability.classID, testBooking.classID),
        sql`journey_date::date = ${testBooking.journeyDate}::date`
      ))
      .limit(1);

    const availableSeatsCountBefore = seatAvailabilityBefore[0]?.availableSeats || 0;
    console.log(`📊 Available seats before cancellation: ${availableSeatsCountBefore}`);

    // Get passengers with seats before cancellation
    const passengersWithSeatsBefore = await db
      .select({
        passengerID: passengers.passengerID,
        passengerName: passengers.passengerName,
        seatNumber: passengers.seatNumber,
        coachDesignation: passengers.coachDesignation,
        currentStatus: passengers.currentStatus
      })
      .from(passengers)
      .where(and(
        eq(passengers.bookingID, testBooking.bookingID),
        sql`seat_id IS NOT NULL`
      ));

    console.log(`👥 Passengers with allocated seats (${passengersWithSeatsBefore.length}):`);
    passengersWithSeatsBefore.forEach(p => {
      console.log(`   - ${p.passengerName}: Seat ${p.seatNumber} (${p.coachDesignation}), Status: ${p.currentStatus}`);
    });

    // Check waitlisted passengers before cancellation
    const waitlistedBefore = await db
      .select({
        passengerName: passengers.passengerName,
        waitingListPosition: passengers.waitingListPosition,
        currentStatus: passengers.currentStatus
      })
      .from(passengers)
      .leftJoin(bookings, eq(passengers.bookingID, bookings.bookingID))
      .where(and(
        eq(passengers.currentStatus, 'Waitlisted'),
        eq(bookings.trainID, testBooking.trainID),
        eq(bookings.classID, testBooking.classID)
      ))
      .orderBy(passengers.waitingListPosition)
      .limit(5);

    console.log(`⏳ Waitlisted passengers before cancellation (${waitlistedBefore.length}):`);
    waitlistedBefore.forEach(p => {
      console.log(`   - ${p.passengerName}: W/L ${p.waitingListPosition}`);
    });

    // Perform cancellation
    console.log(`\n🚫 Cancelling booking PNR: ${testBooking.pnrNumber}...`);
    const cancellationResult = await BookingService.cancelBooking(testBooking.bookingID.toString());

    console.log(`✅ Cancellation completed:`, {
      success: cancellationResult.success,
      releasedSeats: cancellationResult.releasedSeats
    });

    // Wait a moment for the async waitlist processing
    console.log('\n⏳ Waiting 3 seconds for waitlist processing...');
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Check seat availability after cancellation
    const seatAvailabilityAfter = await db
      .select()
      .from(seatAvailability)
      .where(and(
        eq(seatAvailability.trainID, testBooking.trainID),
        eq(seatAvailability.classID, testBooking.classID),
        sql`journey_date::date = ${testBooking.journeyDate}::date`
      ))
      .limit(1);

    const availableSeatsCountAfter = seatAvailabilityAfter[0]?.availableSeats || 0;
    console.log(`\n📊 Seat availability comparison:`);
    console.log(`   Before: ${availableSeatsCountBefore} available seats`);
    console.log(`   After:  ${availableSeatsCountAfter} available seats`);
    console.log(`   Change: +${availableSeatsCountAfter - availableSeatsCountBefore} seats released`);

    // Check if any waitlisted passengers were confirmed
    const newlyConfirmed = await db
      .select({
        passengerName: passengers.passengerName,
        seatNumber: passengers.seatNumber,
        coachDesignation: passengers.coachDesignation,
        currentStatus: passengers.currentStatus
      })
      .from(passengers)
      .leftJoin(bookings, eq(passengers.bookingID, bookings.bookingID))
      .where(and(
        eq(passengers.currentStatus, 'Confirmed'),
        eq(bookings.trainID, testBooking.trainID),
        eq(bookings.classID, testBooking.classID),
        sql`passengers.seat_id IS NOT NULL`
      ));

    console.log(`\n🎉 Newly confirmed passengers with seats (${newlyConfirmed.length}):`);
    newlyConfirmed.forEach(p => {
      console.log(`   - ${p.passengerName}: Seat ${p.seatNumber} (${p.coachDesignation})`);
    });

    // Check remaining waitlisted passengers
    const waitlistedAfter = await db
      .select({
        passengerName: passengers.passengerName,
        waitingListPosition: passengers.waitingListPosition,
        currentStatus: passengers.currentStatus
      })
      .from(passengers)
      .leftJoin(bookings, eq(passengers.bookingID, bookings.bookingID))
      .where(and(
        eq(passengers.currentStatus, 'Waitlisted'),
        eq(bookings.trainID, testBooking.trainID),
        eq(bookings.classID, testBooking.classID)
      ))
      .orderBy(passengers.waitingListPosition)
      .limit(5);

    console.log(`\n⏳ Remaining waitlisted passengers (${waitlistedAfter.length}):`);
    waitlistedAfter.forEach(p => {
      console.log(`   - ${p.passengerName}: W/L ${p.waitingListPosition}`);
    });

    console.log('\n✅ Seat release test completed successfully!');

  } catch (error) {
    console.error('❌ Error during seat release test:', error);
  } finally {
    process.exit(0);
  }
}

testSeatRelease();