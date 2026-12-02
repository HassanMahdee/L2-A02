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

const corsOptions = config.corsOrigin
  ? { origin: config.corsOrigin.split(",").map((origin) => origin.trim()) }
  : undefined;
app.use(cors(corsOptions));

app.use(express.json({ limit: "100kb" }));
app.use(requestLogger);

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

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);

app.use((req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
});

app.use(errorHandler);

export default app;
