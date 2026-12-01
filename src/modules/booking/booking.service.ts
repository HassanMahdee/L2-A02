/*
 * FILE: modules/booking/booking.service.ts
 *
 * TODO:
 * [ ] [REQUIRED] Define BookingRow, BookingWithEvent, BookTicketsInput types.
 * [ ] [REQUIRED] bookTickets (DB transaction + event row lock): check 404 missing -> 403 own event -> 400 past date -> 400 insufficient seats -> compute total_price -> decrement available_seats + updated_at -> insert confirmed booking.
 * [ ] [REQUIRED] getUserBookings: fetch req.user.id bookings newest first with nested event { id, title, date, location }.
 * [ ] [REQUIRED] cancelBooking (DB transaction + row locks): check 404 missing -> 403 not owner -> 409 already cancelled -> 400 past date -> update status 'cancelled' + updated_at -> restore available_seats + updated_at.
 *
 * FLOW:
 * booking.controller.ts -> booking.service.ts -> config/db.ts (events + bookings) -> booking.controller.ts
 *
 * DEPENDS ON:
 * - config/db.ts (pool.connect transactions), utils/appError.ts
 *
 * NEXT:
 * - booking.controller.ts
 */
