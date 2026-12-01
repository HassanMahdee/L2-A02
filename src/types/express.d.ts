// Importing "express" ensures Express's global namespace types are loaded even when
// tsconfig.json sets "types": ["node"] and "moduleDetection": "force".
import "express";

export type UserRole = "attendee" | "organizer";

export interface AuthUser {
  id: number;
  role: UserRole;
}

// Declaration merging adds req.user to every Express Request across routes and controllers.
// Including "| undefined" keeps it compatible with "exactOptionalPropertyTypes": true.
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser | undefined;
    }
  }
}
