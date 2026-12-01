import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import config from "../config/env.js";
import type { UserRole } from "../types/express.js";
import { AppError } from "../utils/appError.js";

/**
 * Extracts a JWT token from the Authorization header.
 * Per spec, both "Authorization: Bearer <token>" and "Authorization: <token>" are accepted.
 */
function extractToken(authHeader: string | undefined): string | null {
  if (!authHeader) {
    return null;
  }

  const trimmed = authHeader.trim();
  if (!trimmed) {
    return null;
  }

  // Handle "Bearer <token>" (case-insensitive prefix)
  if (/^bearer\s+/i.test(trimmed)) {
    const token = trimmed.replace(/^bearer\s+/i, "").trim();
    return token && !/\s/.test(token) ? token : null;
  }

  // Handle raw "<token>" directly (reject values with spaces such as "Basic abc" or "Bearer")
  if (/\s/.test(trimmed)) {
    return null;
  }

  return trimmed;
}

/**
 * Authentication middleware:
 * Verifies the JWT signature and attaches { id, role } onto req.user.
 */
export const authenticate: RequestHandler = (req, _res, next) => {
  const token = extractToken(req.headers.authorization);
  if (!token) {
    throw new AppError("Unauthorized: missing or malformed token", 401);
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);

    // Ensure the decoded payload is an object with valid { id, role } claims
    if (
      typeof decoded !== "object" ||
      decoded === null ||
      typeof decoded.id !== "number" ||
      (decoded.role !== "attendee" && decoded.role !== "organizer")
    ) {
      throw new AppError("Unauthorized: invalid token payload", 401);
    }

    req.user = {
      id: decoded.id,
      role: decoded.role,
    };

    next();
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError("Unauthorized: invalid or expired token", 401);
  }
};

/**
 * Role-based authorization (RBAC) middleware factory:
 * Always mount AFTER `authenticate` so req.user is populated.
 */
export function authorize(...allowedRoles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      throw new AppError("Unauthorized: authentication required", 401);
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(
        "Forbidden: you do not have permission to perform this action",
        403,
      );
    }

    next();
  };
}
