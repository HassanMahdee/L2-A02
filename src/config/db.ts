/*
 * FILE: config/db.ts
 *
 * TODO:
 * [x] [REQUIRED] Create and export pg Pool from pooled DATABASE_URL.
 * [x] [OPTIONAL] Attach pool idle-client error listener (handles Neon scale-to-zero disconnects).
 * [x] [REQUIRED] Implement and export initDb() using direct DATABASE_URL_UNPOOLED (fallback DATABASE_URL) for DDL.
 * [x] [CONFLICT FIX - events.category] Stored as VARCHAR(100) NOT NULL string tag.
 * [x] [CONFLICT FIX - events.date] Stored as single TIMESTAMPTZ NOT NULL field.
 * [x] [CONFLICT FIX - constraints] Enforced NOT NULL + CHECK rules on users.role, events.available_seats <= total_seats,
 *     events.organizer_id, bookings.attendee_id, and bookings.status.
 */

import { Pool } from "pg";
// In TypeScript with "module": "nodenext", relative imports use ".js" because compiled files in dist/ are .js.
import config from "./env.js";

// Pooled connection (-pooler) for runtime application queries & transactions (per neon-postgres skill).
export const pool = new Pool({
  connectionString: config.databaseUrl,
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

export default pool;
