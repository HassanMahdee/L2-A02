import cors from "cors";
import express, { type Request, type Response } from "express";
import { pool } from "./config/db.js";
import config from "./config/env.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { requestLogger } from "./middlewares/logger.middleware.js";
import authRouter from "./modules/auth/auth.route.js";
import bookingRouter from "./modules/booking/booking.route.js";
import eventRouter from "./modules/event/event.route.js";
import { AppError } from "./utils/appError.js";

const app = express();

// 1. Global application middleware
// Restrict CORS origins if CORS_ORIGIN is configured; otherwise allow all origins for API testing.
const corsOptions = config.corsOrigin
  ? { origin: config.corsOrigin.split(",").map((origin) => origin.trim()) }
  : undefined;
app.use(cors(corsOptions));

// Limit request body size to 100kb to guard against oversized JSON payload attacks.
app.use(express.json({ limit: "100kb" }));
app.use(requestLogger);

// 2. Root health-check endpoint verifying live pooled Neon Postgres connectivity
app.get("/", async (_req: Request, res: Response) => {
  try {
    const [timeResult, tablesResult] = await Promise.all([
      pool.query<{ server_time: Date }>("SELECT NOW() AS server_time"),
      pool.query<{ table_name: string }>(
        `SELECT table_name
         FROM information_schema.tables
         WHERE table_schema = 'public'
           AND table_name = ANY($1::text[])
         ORDER BY table_name`,
        [["users", "events", "bookings"]],
      ),
    ]);

    const serverTime = timeResult.rows[0]?.server_time ?? null;
    const tables = tablesResult.rows.map((row) => row.table_name);

    res.status(200).json({
      success: true,
      message: "EventHive API is running",
      data: {
        database: "connected",
        tables,
        server_time: serverTime,
      },
    });
  } catch {
    res.status(503).json({
      success: false,
      message: "Database connection unavailable",
    });
  }
});

// 3. Versioned API routes
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);

// 4. Custom 404 catch-all handler (Express 5 removes bare "*" wildcard paths)
app.use((req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
});

// 5. Centralized error-handling middleware (MUST be mounted last)
app.use(errorHandler);

export default app;
