/*
 * FILE: middlewares/error.middleware.ts
 *
 * TODO:
 * [ ] [REQUIRED] Implement 4-parameter Express ErrorRequestHandler (err, req, res, next).
 * [ ] [REQUIRED] Format AppError responses as { success: false, message, errors? }.
 * [ ] [REQUIRED] Map malformed JSON (400), JWT errors (401), and pg constraint codes (23505->409, 22P02/23503/23514->400).
 * [ ] [OPTIONAL] Map ZodError to 400 "Validation Error" with [{ field, message }] if Zod is used.
 * [ ] [REQUIRED] Fallback unknown errors to 500 without leaking stack traces or raw DB errors.
 *
 * FLOW:
 * Routes / Middlewares / Services / 404 -> error.middleware.ts -> HTTP Error JSON
 *
 * DEPENDS ON:
 * - utils/appError.ts
 *
 * USED BY:
 * - app.ts (mounted last)
 */
