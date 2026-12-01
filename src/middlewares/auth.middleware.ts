/*
 * FILE: middlewares/auth.middleware.ts
 *
 * TODO:
 * [ ] [REQUIRED] Implement authenticate():
 *     - Accept "Authorization: Bearer <token>" and "Authorization: <token>" (401 AppError if missing/invalid).
 *     - Verify JWT with JWT_SECRET, validate { id, role }, attach to req.user, call next().
 * [ ] [REQUIRED] Implement authorize(...roles):
 *     - Check req.user exists (401) and req.user.role is allowed (403 AppError if not).
 *
 * FLOW:
 * Protected Route -> authenticate -> authorize -> Controller -> (401/403 -> error.middleware.ts)
 *
 * DEPENDS ON:
 * - config/env.ts, utils/appError.ts, types/express.d.ts
 *
 * USED BY:
 * - event.route.ts, booking.route.ts
 *
 * NEXT:
 * - event.route.ts, booking.route.ts
 */
