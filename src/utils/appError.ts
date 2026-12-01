export interface ValidationErrorItem {
  field: string;
  message: string;
}

/**
 * Custom error class for expected business/HTTP errors (400, 401, 403, 404, 409).
 * Centralized error middleware treats AppError instances as safe to show to clients.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly errors?: ValidationErrorItem[] | undefined;

  constructor(
    message: string,
    statusCode: number,
    errors?: ValidationErrorItem[],
  ) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.errors = errors;

    // Restore prototype chain so `err instanceof AppError` always returns true.
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}
