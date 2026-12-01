/*
 * FILE: config/db.ts
 *
 * TODO:
 * [ ] [REQUIRED] Create and export pg Pool from DATABASE_URL (SSL if hosted DB requires it).
 * [ ] [OPTIONAL] Attach pool idle-client error listener.
 * [ ] [REQUIRED] Implement and export initDb() with try/catch for users, events, bookings tables.
 * [ ] [CONFLICT FIX - events.category] String tag (e.g., "tech"), NOT array.
 * [ ] [CONFLICT FIX - events.date] Single timestamp field, NOT separate date + time columns.
 * [ ] [CONFLICT FIX - constraints] Enforce NOT NULL + CHECK rules for:
 *     - users.role ('attendee' | 'organizer', default 'attendee')
 *     - events.available_seats (>= 0 and <= total_seats)
 *     - events.organizer_id (NOT NULL FK -> users.id)
 *     - bookings.attendee_id (NOT NULL FK -> users.id)
 *     - bookings.status ('confirmed' | 'cancelled', default 'confirmed')
 * [ ] [REQUIRED] Enforce > 0 on total_seats/tickets_booked, >= 0 + 2 decimals on price/total_price, and cascade delete on bookings.event_id.
 *
 * FLOW:
 * config/env.ts -> config/db.ts (initDb + pool) -> server.ts & module services
 *
 * DEPENDS ON:
 * - config/env.ts
 *
 * NEXT:
 * - utils/appError.ts, types/express.d.ts
 */
