import { Pool, type PoolClient } from "pg";
// In TypeScript with "module": "nodenext", relative imports use ".js" because compiled files in dist/ are .js.
import config from "./env.js";

// Pooled connection (-pooler) for runtime queries and transactions.
// Explicit timeouts prevent hung requests and handle Neon serverless scale-to-zero cleanly.
export const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

pool.on("error", (err: Error) => {
  console.error("Unexpected PostgreSQL pool error:", err.message);
});

const SCHEMA_DDL = `
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100) NOT NULL,
    date TIMESTAMPTZ NOT NULL,
    location VARCHAR(255) NOT NULL,
    total_seats INTEGER NOT NULL CHECK (total_seats > 0),
    available_seats INTEGER NOT NULL CHECK (available_seats >= 0 AND available_seats <= total_seats),
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    organizer_id INTEGER NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    attendee_id INTEGER NOT NULL REFERENCES users(id),
    tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
    total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  -- Indexes speed up common lookups and sorting (newest events, user booking history, confirmed counts)
  CREATE INDEX IF NOT EXISTS idx_events_organizer_id ON events (organizer_id);
  CREATE INDEX IF NOT EXISTS idx_events_created_at ON events (created_at DESC, id DESC);
  CREATE INDEX IF NOT EXISTS idx_bookings_event_id_status ON bookings (event_id, status);
  CREATE INDEX IF NOT EXISTS idx_bookings_attendee_id_created_at ON bookings (attendee_id, created_at DESC, id DESC);
`;

/**
 * Initialize PostgreSQL schema using a direct (unpooled) Neon connection when available,
 * avoiding PgBouncer transaction-mode limitations on DDL.
 */
export async function initDb(): Promise<void> {
  const migrationUrl = config.databaseUrlUnpooled ?? config.databaseUrl;
  const migrationPool = new Pool({ connectionString: migrationUrl });

  try {
    await migrationPool.query(SCHEMA_DDL);
  } catch (err) {
    console.error("Database initialization failed:", err);
    throw err;
  } finally {
    await migrationPool.end();
  }
}

/**
 * Runs multiple SQL statements inside a single atomic PostgreSQL transaction.
 * Either ALL queries succeed (COMMIT) or ALL changes undo on any error (ROLLBACK).
 * Always releases the dedicated pool client in `finally` so connections never leak.
 */
export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    // Ignore rollback errors if the connection dropped before rollback completed
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

export default pool;
