/*
 * FILE: modules/booking/booking.route.ts
 *
 * TODO:
 * [ ] [REQUIRED] Protect all booking routes with authenticate (401 on missing/invalid JWT).
 * [ ] [REQUIRED] Mount POST / -> bookTickets, GET / -> getUserBookings, PATCH /:id/cancel -> cancelBooking.
 * [ ] [OPTIONAL] Attach authorize('attendee', 'organizer') or Zod validation middleware.
 * [ ] [REQUIRED] Export bookingRouter.
 *
 * FLOW:
 * app.ts (/api/v1/bookings) -> booking.route.ts -> auth.middleware.ts -> booking.controller.ts
 *
 * DEPENDS ON:
 * - middlewares/auth.middleware.ts, booking.controller.ts
 *
 * NEXT:
 * - app.ts
 */
