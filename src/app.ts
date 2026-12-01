/*
 * FILE: app.ts
 *
 * TODO (Registration Order):
 * [x] 1. Global middleware: [REQUIRED] express.json(); [ ] [OPTIONAL] cors, cookie-parser, logger.middleware.ts.
 * [x] 2. Root health-check: GET / verifying live Neon PostgreSQL pool connectivity.
 * [ ] 3. API routes:
 *     - [REQUIRED] /api/v1/auth -> auth.route.ts
 *     - [REQUIRED] /api/v1/events -> event.route.ts
 *     - [REQUIRED] /api/v1/bookings -> booking.route.ts
 * [ ] 4. Custom 404 handler: [OPTIONAL] catch-all after routes (Express 5: no bare '*' path).
 * [ ] 5. Global error handler: [REQUIRED] mount error.middleware.ts LAST.
 * [x] [REQUIRED] Export app.
 */

import express, { type Request, type Response } from "express";
import { pool } from "./config/db.js";

const app = express();

// 1. Global application middleware
app.use(express.json());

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

// 3. API routes (TODO: mount /api/v1/auth, /api/v1/events, /api/v1/bookings)

// 4. Custom 404 handler (TODO)

// 5. Global error handler (TODO: mount error.middleware.ts LAST)

export default app;