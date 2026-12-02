import type { RequestHandler } from "express";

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
