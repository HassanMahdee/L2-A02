/*
 * FILE: modules/event/event.controller.ts
 *
 * TODO:
 * [ ] [REQUIRED] createEvent: validate body (400), use req.user.id as organizer_id (never body), return 201.
 * [ ] [REQUIRED] getAllEvents: read optional req.query.search, return 200 (empty -> []).
 * [ ] [REQUIRED] getEventById: validate :id integer (400), return 200.
 * [ ] [REQUIRED] updateEvent: validate :id (400) and non-empty updatable fields (400), pass req.user.id, return 200.
 * [ ] [REQUIRED] deleteEvent: validate :id (400), pass req.user.id, return 200 (data: null).
 * [ ] [DECISION REQUIRED / OPTIONAL] Keep { success, message, data } formatting inline here or extract a shared helper into utils/.
 *
 * FLOW:
 * event.route.ts -> event.controller.ts -> event.service.ts -> HTTP Response / error.middleware.ts
 *
 * DEPENDS ON:
 * - event.service.ts, utils/appError.ts, types/express.d.ts
 *
 * NEXT:
 * - event.route.ts
 */
