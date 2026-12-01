import { pool, withTransaction } from "../../config/db.js";
import { AppError } from "../../utils/appError.js";
import type { BookTicketsInput } from "./booking.validation.js";

export type BookingStatus = "confirmed" | "cancelled";

export interface BookingRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string; // pg returns NUMERIC(10, 2) as formatted string like "3000.00"
  status: BookingStatus;
  created_at: Date;
  updated_at: Date;
}

export interface BookingWithEvent {
  id: number;
  event: {
    id: number;
    title: string;
    date: Date;
    location: string;
  };
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
}

interface LockedEventRow {
  id: number;
  organizer_id: number;
  date: Date;
  available_seats: number;
  price: string;
}

interface UserBookingJoinedRow {
  id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
}

interface LockedBookingRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  status: BookingStatus;
  event_date: Date;
}

const BOOKING_COLUMNS = `
  id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at
`;

export async function bookTickets(
  userId: number,
  input: BookTicketsInput,
): Promise<BookingRow> {
  return withTransaction(async (client) => {
    // FOR UPDATE locks this event row until COMMIT/ROLLBACK so two concurrent buyers
    // cannot read the same available_seats count and oversell the event.
    const eventResult = await client.query<LockedEventRow>(
      `SELECT id, organizer_id, date, available_seats, price
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [input.event_id],
    );

    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError("Event not found", 404);
    }

    if (event.organizer_id === userId) {
      throw new AppError(
        "Forbidden: organizers cannot book tickets for their own events",
        403,
      );
    }

    if (new Date(event.date) <= new Date()) {
      throw new AppError(
        "Cannot book tickets for an event that has already passed",
        400,
      );
    }

    if (event.available_seats < input.tickets_booked) {
      throw new AppError("Insufficient available seats for this event", 400);
    }

    // Calculate in integer cents to prevent floating-point drift (e.g. 19.99 * 3).
    const unitPriceCents = Math.round(Number(event.price) * 100);
    const totalPrice = ((unitPriceCents * input.tickets_booked) / 100).toFixed(
      2,
    );

    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1,
           updated_at = NOW()
       WHERE id = $2`,
      [input.tickets_booked, event.id],
    );

    const bookingResult = await client.query<BookingRow>(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING ${BOOKING_COLUMNS}`,
      [event.id, userId, input.tickets_booked, totalPrice],
    );

    const createdBooking = bookingResult.rows[0];
    if (!createdBooking) {
      throw new AppError("Failed to create booking", 500);
    }

    return createdBooking;
  });
}

export async function getUserBookings(
  userId: number,
): Promise<BookingWithEvent[]> {
  // Single JOIN query returns user bookings (newest first) with nested event summary.
  const result = await pool.query<UserBookingJoinedRow>(
    `SELECT
       b.id,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at,
       e.id AS event_id,
       e.title AS event_title,
       e.date AS event_date,
       e.location AS event_location
     FROM bookings b
     JOIN events e ON b.event_id = e.id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [userId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
}

export async function cancelBooking(
  bookingId: number,
  userId: number,
): Promise<BookingRow> {
  return withTransaction(async (client) => {
    // Lock the booking row so two simultaneous cancel requests cannot restore seats twice.
    const existingResult = await client.query<LockedBookingRow>(
      `SELECT
         b.id,
         b.event_id,
         b.attendee_id,
         b.tickets_booked,
         b.status,
         e.date AS event_date
       FROM bookings b
       JOIN events e ON b.event_id = e.id
       WHERE b.id = $1
       FOR UPDATE OF b`,
      [bookingId],
    );

    const booking = existingResult.rows[0];
    if (!booking) {
      throw new AppError("Booking not found", 404);
    }

    if (booking.attendee_id !== userId) {
      throw new AppError(
        "Forbidden: you do not have permission to cancel this booking",
        403,
      );
    }

    if (booking.status === "cancelled") {
      throw new AppError("Booking is already cancelled", 409);
    }

    if (new Date(booking.event_date) <= new Date()) {
      throw new AppError(
        "Cannot cancel a booking after the event has started",
        400,
      );
    }

    const updatedBookingResult = await client.query<BookingRow>(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = NOW()
       WHERE id = $1
       RETURNING ${BOOKING_COLUMNS}`,
      [booking.id],
    );

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );

    const updatedBooking = updatedBookingResult.rows[0];
    if (!updatedBooking) {
      throw new AppError("Failed to cancel booking", 500);
    }

    return updatedBooking;
  });
}
