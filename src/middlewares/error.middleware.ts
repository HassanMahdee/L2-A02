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

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
    return;
  }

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
      err.code === "22P02" ||
      err.code === "22003" ||
      err.code === "23502" ||
      err.code === "23503" ||
      err.code === "23514"
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid request data",
      });
      return;
    }
  }

  console.error("Unhandled server error:", err);
  res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
};
