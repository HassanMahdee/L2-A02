import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import config from "../config/env.js";
import type { UserRole } from "../types/express.js";
import { AppError } from "../utils/appError.js";

function extractToken(authHeader: string | undefined): string | null {
  if (!authHeader) {
    return null;
  }

  const trimmed = authHeader.trim();
  if (!trimmed) {
    return null;
  }

  if (/^bearer\s+/i.test(trimmed)) {
    const token = trimmed.replace(/^bearer\s+/i, "").trim();
    return token && !/\s/.test(token) ? token : null;
  }

  if (/\s/.test(trimmed)) {
    return null;
  }

  return trimmed;
}

export const authenticate: RequestHandler = (req, _res, next) => {
  const token = extractToken(req.headers.authorization);
  if (!token) {
    throw new AppError("Unauthorized: missing or malformed token", 401);
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);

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
