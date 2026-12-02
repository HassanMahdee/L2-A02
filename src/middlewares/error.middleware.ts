import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { AppError, type ValidationErrorItem } from "../utils/appError.js";

interface PgErrorLike {
  code?: string;
  constraint?: string;
}

function isPgError(err: unknown): err is PgErrorLike {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    typeof (err as PgErrorLike).code === "string"
  );
}

/**
 * Centralized Express 5 Error Handler (must have all 4 parameters: err, req, res, next).
 * Every error thrown inside async controllers/middlewares lands here automatically in Express 5.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // 1. Expected business/HTTP errors thrown intentionally via `new AppError(...)`
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
    return;
  }

  // 2. Zod schema validation errors -> convert Zod's `issues` array into [{ field, message }]
  // Why this is nicer than manual checks: Zod checks ALL fields at once and gives exact paths.
  if (err instanceof ZodError) {
    const errors: ValidationErrorItem[] = err.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join(".") : "body",
      message: issue.message,
    }));

    res.status(400).json({
      success: false,
      message: "Validation Error",
      errors,
    });
    return;
  }

  // 3. Malformed JSON syntax or oversized payload (thrown by express.json())
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({
      success: false,
      message: "Invalid JSON payload",
    });
    return;
  }

  if (
    typeof err === "object" &&
    err !== null &&
    "type" in err &&
    (err as { type?: string }).type === "entity.too.large"
  ) {
    res.status(413).json({
      success: false,
      message: "Request payload too large",
    });
    return;
  }

  // 4. JWT verification errors (fallback in case JWT is verified outside auth.middleware.ts)
  if (
    err instanceof Error &&
    (err.name === "TokenExpiredError" ||
      err.name === "JsonWebTokenError" ||
      err.name === "NotBeforeError")
  ) {
    res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
    return;
  }

  // 5. PostgreSQL constraint error codes mapped safely without exposing raw SQL internals
  if (isPgError(err)) {
    if (err.code === "23505") {
      const message =
        err.constraint === "users_email_key"
          ? "Email already registered"
          : "Resource already exists";
      res.status(409).json({ success: false, message });
      return;
    }

    if (
      err.code === "22P02" || // invalid text syntax (e.g. invalid integer)
      err.code === "22003" || // numeric value out of range (overflow on INT4 / NUMERIC(10, 2))
      err.code === "23502" || // NOT NULL violation
      err.code === "23503" || // foreign key violation
      err.code === "23514" // CHECK constraint violation
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid request data",
      });
      return;
    }
  }

  // 6. Unexpected server bug: log details server-side, send generic 500 to client
  console.error("Unhandled server error:", err);
  res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
};
