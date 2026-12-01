/*
 * FILE: modules/event/event.service.ts
 *
 * TODO:
 * [ ] [REQUIRED] Define EventRow, EventWithOrganizer, CreateEventInput, UpdateEventInput types.
 * [ ] [REQUIRED] createEvent: parameterized insert with available_seats = total_seats and organizer_id = userId.
 * [ ] [REQUIRED] getAllEvents: optional case-insensitive search on title/description; default newest first.
 * [ ] [REQUIRED] getEventById: return event + nested organizer { id, name, email } (404 if missing).
 * [ ] [REQUIRED] updateEvent: check 404 -> 403 owner -> recalculate available_seats = new total_seats - sold confirmed if total_seats changed (400 if < 0) -> dynamic parameterized update + refresh updated_at.
 * [ ] [REQUIRED] deleteEvent: check 404 -> 403 owner -> block with 400 if confirmed bookings exist -> delete event (cascade-removes cancelled bookings).
 * [ ] [DECISION REQUIRED] Query organizer details directly or via user.service.ts.
 *
 * FLOW:
 * event.controller.ts -> event.service.ts -> config/db.ts (events, users, bookings) -> event.controller.ts
 *
 * DEPENDS ON:
 * - config/db.ts, utils/appError.ts
 * - [OPTIONAL] user.service.ts
 *
 * NEXT:
 * - event.controller.ts
 */
