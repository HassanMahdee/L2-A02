import { z } from "zod";

/**
 * Beginner's Zod Guide (Booking Validation)
 * -----------------------------------------
 * Notice how clean this is compared to manual checks:
 * - `tickets_booked`: `.int().min(1)` rejects 0, negatives, decimals like 1.5, and strings like "2".
 * - `:id` param: regex `/^[1-9]\d*$/` ensures invalid URLs like `/bookings/abc/cancel` fail with 400
 *   before ever reaching PostgreSQL.
 */

export const bookingIdParamsSchema = z.object({
  id: z.string().regex(/^[1-9]\d*$/, "Booking ID must be a positive integer"),
});

export const bookTicketsBodySchema = z.object({
  event_id: z
    .number({ message: "event_id must be a number" })
    .int("event_id must be an integer")
    .positive("event_id must be greater than 0")
    .max(2_147_483_647, "event_id exceeds maximum supported ID"),
  tickets_booked: z
    .number({ message: "tickets_booked must be a number" })
    .int("tickets_booked must be an integer")
    .min(1, "Must be at least 1")
    .max(2_147_483_647, "tickets_booked exceeds maximum supported quantity"),
});

export type BookTicketsInput = z.infer<typeof bookTicketsBodySchema>;
