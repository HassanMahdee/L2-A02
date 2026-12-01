import { pool, withTransaction } from "../../config/db.js";
import { AppError } from "../../utils/appError.js";
import type {
  CreateEventInput,
  UpdateEventInput,
} from "./event.validation.js";

export interface EventRow {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string; // pg returns NUMERIC(10, 2) as a formatted decimal string like "1500.00"
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface EventWithOrganizer extends EventRow {
  organizer: {
    id: number;
    name: string;
    email: string;
  };
}

interface EventJoinedOrganizerRow extends EventRow {
  org_id: number;
  org_name: string;
  org_email: string;
}

const EVENT_COLUMNS = `
  id, title, description, category, date, location,
  total_seats, available_seats, price, organizer_id,
  created_at, updated_at
`;

const SIMPLE_UPDATABLE_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "price",
] as const;

function escapeLikePattern(value: string): string {
  // Escape LIKE wildcards (\, %, _) so user search text matches literally.
  return value.replace(/[\\%_]/g, "\\$&");
}

export async function createEvent(
  organizerId: number,
  input: CreateEventInput,
): Promise<EventRow> {
  // available_seats always starts equal to total_seats; organizer_id comes strictly from JWT.
  const result = await pool.query<EventRow>(
    `INSERT INTO events (
       title, description, category, date, location,
       total_seats, available_seats, price, organizer_id
     )
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING ${EVENT_COLUMNS}`,
    [
      input.title,
      input.description,
      input.category,
      input.date,
      input.location,
      input.total_seats,
      input.price,
      organizerId,
    ],
  );

  const created = result.rows[0];
  if (!created) {
    throw new AppError("Failed to create event", 500);
  }

  return created;
}

export async function getAllEvents(search?: string): Promise<EventRow[]> {
  const trimmedSearch = search?.trim();

  if (trimmedSearch) {
    const pattern = `%${escapeLikePattern(trimmedSearch)}%`;
    const result = await pool.query<EventRow>(
      `SELECT ${EVENT_COLUMNS}
       FROM events
       WHERE title ILIKE $1 ESCAPE '\\'
          OR description ILIKE $1 ESCAPE '\\'
       ORDER BY created_at DESC, id DESC`,
      [pattern],
    );
    return result.rows;
  }

  const result = await pool.query<EventRow>(
    `SELECT ${EVENT_COLUMNS}
     FROM events
     ORDER BY created_at DESC, id DESC`,
  );
  return result.rows;
}

export async function getEventById(
  eventId: number,
): Promise<EventWithOrganizer> {
  // Single JOIN query fetches event + safe organizer fields in one round-trip to Neon.
  const result = await pool.query<EventJoinedOrganizerRow>(
    `SELECT
       e.id, e.title, e.description, e.category, e.date, e.location,
       e.total_seats, e.available_seats, e.price, e.organizer_id,
       e.created_at, e.updated_at,
       u.id AS org_id, u.name AS org_name, u.email AS org_email
     FROM events e
     JOIN users u ON e.organizer_id = u.id
     WHERE e.id = $1`,
    [eventId],
  );

  const row = result.rows[0];
  if (!row) {
    throw new AppError("Event not found", 404);
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.org_id,
      name: row.org_name,
      email: row.org_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function updateEvent(
  eventId: number,
  organizerId: number,
  input: UpdateEventInput,
): Promise<EventRow> {
  return withTransaction(async (client) => {
    // Lock the event row first so concurrent ticket bookings cannot race with seat updates.
    const existingResult = await client.query<{
      id: number;
      organizer_id: number;
    }>("SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE", [
      eventId,
    ]);

    const existing = existingResult.rows[0];
    if (!existing) {
      throw new AppError("Event not found", 404);
    }

    if (existing.organizer_id !== organizerId) {
      throw new AppError(
        "Forbidden: only the event organizer can update this event",
        403,
      );
    }

    const setClauses: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    // Column names come strictly from our hardcoded allowlist, and values stay parameterized.
    for (const field of SIMPLE_UPDATABLE_FIELDS) {
      const value = input[field];
      if (value !== undefined) {
        setClauses.push(`${field} = $${paramIndex}`);
        values.push(value);
        paramIndex += 1;
      }
    }

    if (input.total_seats !== undefined) {
      const soldResult = await client.query<{ sold: number }>(
        `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [eventId],
      );
      const sold = soldResult.rows[0]?.sold ?? 0;
      const newAvailableSeats = input.total_seats - sold;

      if (newAvailableSeats < 0) {
        throw new AppError(
          `Cannot reduce total_seats to ${input.total_seats} because ${sold} tickets are already sold`,
          400,
        );
      }

      setClauses.push(`total_seats = $${paramIndex}`);
      values.push(input.total_seats);
      paramIndex += 1;

      setClauses.push(`available_seats = $${paramIndex}`);
      values.push(newAvailableSeats);
      paramIndex += 1;
    }

    setClauses.push("updated_at = NOW()");
    values.push(eventId);

    const updateResult = await client.query<EventRow>(
      `UPDATE events
       SET ${setClauses.join(", ")}
       WHERE id = $${paramIndex}
       RETURNING ${EVENT_COLUMNS}`,
      values,
    );

    const updated = updateResult.rows[0];
    if (!updated) {
      throw new AppError("Failed to update event", 500);
    }

    return updated;
  });
}

export async function deleteEvent(
  eventId: number,
  organizerId: number,
): Promise<void> {
  await withTransaction(async (client) => {
    // Lock the event row so a new booking cannot sneak in while deletion checks run.
    const existingResult = await client.query<{
      id: number;
      organizer_id: number;
    }>("SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE", [
      eventId,
    ]);

    const existing = existingResult.rows[0];
    if (!existing) {
      throw new AppError("Event not found", 404);
    }

    if (existing.organizer_id !== organizerId) {
      throw new AppError(
        "Forbidden: only the event organizer can delete this event",
        403,
      );
    }

    // EXISTS stops scanning as soon as one confirmed booking is found (faster than COUNT(*)).
    const bookingCheck = await client.query<{ has_confirmed: boolean }>(
      `SELECT EXISTS (
         SELECT 1
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'
       ) AS has_confirmed`,
      [eventId],
    );

    if (bookingCheck.rows[0]?.has_confirmed) {
      throw new AppError(
        "Cannot delete an event that has confirmed bookings",
        400,
      );
    }

    // ON DELETE CASCADE on bookings.event_id removes any leftover cancelled bookings automatically.
    await client.query("DELETE FROM events WHERE id = $1", [eventId]);
  });
}
