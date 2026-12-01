/*
 * FILE: app.ts
 *
 * TODO (Registration Order):
 * [ ] 1. Global middleware: [REQUIRED] express.json(); [OPTIONAL] cors, cookie-parser, logger.middleware.ts.
 * [ ] 2. Root health-check: [OPTIONAL] GET / status endpoint.
 * [ ] 3. API routes:
 *     - [REQUIRED] /api/v1/auth -> auth.route.ts
 *     - [REQUIRED] /api/v1/events -> event.route.ts
 *     - [REQUIRED] /api/v1/bookings -> booking.route.ts
 *     - [DECISION REQUIRED] /api/v1/users is outside README scope (zero-mark risk) — leave unmounted by default.
 * [ ] 4. Custom 404 handler: [OPTIONAL] catch-all after routes (Express 5: no bare '*' path).
 * [ ] 5. Global error handler: [REQUIRED] mount error.middleware.ts LAST.
 * [ ] [REQUIRED] Export app.
 *
 * FLOW:
 * Request -> Global Middleware -> Health/API Routes -> 404 Handler -> error.middleware.ts
 *
 * DEPENDS ON:
 * - middlewares/error.middleware.ts, auth.route.ts, event.route.ts, booking.route.ts
 * - [OPTIONAL] middlewares/logger.middleware.ts, utils/appError.ts
 *
 * NEXT:
 * - server.ts
 */