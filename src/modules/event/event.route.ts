/*
 * FILE: modules/event/event.route.ts
 *
 * TODO:
 * [ ] [REQUIRED] Public: GET / -> getAllEvents; GET /:id -> getEventById.
 * [ ] [REQUIRED] Organizer-only (authenticate + authorize('organizer')): POST /, PATCH /:id, DELETE /:id.
 * [ ] [OPTIONAL] Attach Zod validation middleware (or validate inside event.controller.ts).
 * [ ] [REQUIRED] Export eventRouter.
 *
 * FLOW:
 * app.ts (/api/v1/events) -> event.route.ts -> [auth.middleware.ts] -> event.controller.ts
 *
 * DEPENDS ON:
 * - middlewares/auth.middleware.ts, event.controller.ts
 *
 * NEXT:
 * - app.ts
 */
