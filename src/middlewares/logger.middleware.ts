import type { RequestHandler } from "express";

/**
 * Lightweight request logger.
 * Logs only method, URL, status code, and response time—never Authorization headers or passwords.
 */
export const requestLogger: RequestHandler = (req, res, next) => {
  const startTime = performance.now();

  res.on("finish", () => {
    const durationMs = (performance.now() - startTime).toFixed(1);
    console.log(
      `${req.method} ${req.originalUrl} ${res.statusCode} - ${durationMs}ms`,
    );
  });

  next();
};
