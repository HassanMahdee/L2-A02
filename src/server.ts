/*
 * FILE: server.ts
 *
 * TODO:
 * [x] [REQUIRED] Load env config before DB/app startup.
 * [x] [REQUIRED] Await initDb() before starting the listener; exit non-zero on failure.
 * [x] [REQUIRED] Start Express app on configured PORT.
 * [x] [OPTIONAL] Handle SIGINT/SIGTERM to close server and DB pool cleanly.
 *
 * FLOW:
 * config/env.ts -> config/db.ts (initDb) -> app.ts -> HTTP Listener
 */

import type { Server } from "http";
import config from "./config/env.js";
import { initDb, pool } from "./config/db.js";
import app from "./app.js";

let server: Server | undefined;

async function startServer(): Promise<void> {
  try {
    await initDb();
    server = app.listen(config.port, () => {
      console.log(`EventHive server listening on port ${config.port}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    await pool.end().catch(() => undefined);
    process.exit(1);
  }
}

async function shutdown(signal: string): Promise<void> {
  console.log(`Received ${signal}, shutting down...`);
  if (server) {
    await new Promise<void>((resolve) => {
      server?.close(() => resolve());
    });
  }
  await pool.end();
  process.exit(0);
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

void startServer();
