import type { Response } from "express";

/**
 * Sends the standard EventHive JSON success envelope across all endpoints:
 * { success: true, message, data }
 */
export function sendResponse<T>(
  res: Response,
  statusCode: number,
  message: string,
  data: T,
): void {
  res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}
