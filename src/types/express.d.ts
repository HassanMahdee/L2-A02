/*
 * FILE: types/express.d.ts
 *
 * TODO:
 * [ ] [REQUIRED] Augment Express Request with optional user?: { id: number; role: 'attendee' | 'organizer' }.
 * [ ] [REQUIRED] Verify compilation under strict: true and exactOptionalPropertyTypes: true.
 * [ ] [DECISION REQUIRED] Confirm tsconfig.json "types": ["node"] still picks up this declaration.
 *
 * FLOW:
 * auth.middleware.ts (sets req.user) -> Protected Controllers (read req.user.id / req.user.role)
 *
 * USED BY:
 * - middlewares/auth.middleware.ts, event.controller.ts, booking.controller.ts
 *
 * NEXT:
 * - middlewares/auth.middleware.ts
 */
