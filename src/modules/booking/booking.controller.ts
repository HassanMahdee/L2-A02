/*
 * FILE: modules/booking/booking.controller.ts
 *
 * TODO:
 * [ ] [REQUIRED] bookTickets: validate { event_id, tickets_booked } (400), pass req.user.id, return 201.
 * [ ] [REQUIRED] getUserBookings: pass req.user.id, return 200 (empty -> []).
 * [ ] [REQUIRED] cancelBooking: validate :id integer (400), pass req.user.id, return 200.
 * [ ] [DECISION REQUIRED / OPTIONAL] Keep { success, message, data } formatting inline here or extract a shared helper into utils/.
 *
 * FLOW:
 * booking.route.ts -> booking.controller.ts -> booking.service.ts -> HTTP Response / error.middleware.ts
 *
 * DEPENDS ON:
 * - booking.service.ts, utils/appError.ts, types/express.d.ts
 *
 * NEXT:
 * - booking.route.ts
 */
