import type { RequestHandler } from "express";
import type { ZodType } from "zod";

/**
 * Schema bundle accepted by `validate(...)`.
 * Each key matches the part of the Express request you want Zod to verify.
 */
export interface ValidationSchemas {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

/**
 * Beginner-Friendly Zod Validation Middleware
 * -----------------------------------------
 * Why Zod is better than traditional manual `if (...)` checks:
 * 1. One schema checks data types, trims whitespace, enforces min/max bounds, and catches ALL
 *    invalid fields at once (instead of writing dozens of `if/typeof` lines per controller).
 * 2. It avoids classic JS bugs—for example `if (!price)` rejecting free events (`price: 0`),
 *    or `parseInt("12abc", 10)` returning `12` instead of rejecting an invalid `:id` param.
 * 3. In Express 5, when `parseAsync(...)` throws a `ZodError`, Express automatically forwards it
 *    to `error.middleware.ts`, which formats `[{ field, message }]` consistently across all routes.
 */
export function validate(schemas: ValidationSchemas): RequestHandler {
  return async (req, _res, next) => {
    // Validate each section separately so Zod error paths stay clean
    // (e.g. "tickets_booked" instead of "body.tickets_booked").
    if (schemas.params) {
      await schemas.params.parseAsync(req.params);
    }

    if (schemas.query) {
      // Important Express 5 note: req.query is a read-only getter in Express 5,
      // so we validate it without trying to overwrite `req.query = ...`.
      await schemas.query.parseAsync(req.query);
    }

    if (schemas.body) {
      // Reassigning req.body replaces raw input with Zod's cleaned/trimmed output
      // (for example, trimmed titles and lowercased emails).
      req.body = await schemas.body.parseAsync(req.body);
    }

    next();
  };
}
