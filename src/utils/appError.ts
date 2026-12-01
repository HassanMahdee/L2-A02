/*
 * FILE: utils/appError.ts
 *
 * TODO:
 * [ ] [REQUIRED] Export AppError class extending Error with statusCode, optional errors ([{ field, message }]), and isOperational.
 * [ ] [REQUIRED] Restore prototype chain / capture stack trace so instanceof AppError works reliably.
 * [ ] [REQUIRED] Ensure strict-mode compatibility (exactOptionalPropertyTypes).
 *
 * FLOW:
 * Services / Controllers / auth.middleware.ts (throw AppError) -> error.middleware.ts
 *
 * USED BY:
 * - middlewares/auth.middleware.ts, middlewares/error.middleware.ts
 * - auth.service.ts, event.controller.ts, event.service.ts, booking.controller.ts, booking.service.ts
 *
 * NEXT:
 * - middlewares/error.middleware.ts, middlewares/auth.middleware.ts
 */
