import { z } from "zod";

/**
 * Beginner's Zod Guide (Event Validation)
 * ---------------------------------------
 * Notice how Zod prevents common edge-case bugs:
 * - Path `:id`: regex `/^[1-9]\d*$/` rejects `"12abc"`, `"0"`, `"-5"`, and `"1.5"`.
 * - Free events: `.nonnegative()` allows `price: 0`, whereas `if (!price)` would wrongly reject 0!
 * - Partial updates: `.partial().refine(...)` guarantees at least one valid field is sent on PATCH,
 *   while automatically stripping unknown fields like `organizer_id` or `available_seats`.
 */

export const eventIdParamsSchema = z.object({
  id: z.string().regex(/^[1-9]\d*$/, "Event ID must be a positive integer"),
});

export const getAllEventsQuerySchema = z.object({
  search: z.string().optional(),
});

export const createEventBodySchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(255, "Title cannot exceed 255 characters"),
  description: z.string().trim().min(1, "Description is required"),
  category: z
    .string()
    .trim()
    .min(1, "Category is required")
    .max(100, "Category cannot exceed 100 characters"),
  date: z
    .string()
    .trim()
    .min(1, "Date is required")
    .refine(
      (value) => !Number.isNaN(Date.parse(value)),
      "Date must be a valid ISO date/time string",
    ),
  location: z
    .string()
    .trim()
    .min(1, "Location is required")
    .max(255, "Location cannot exceed 255 characters"),
  total_seats: z
    .number({ message: "total_seats must be a number" })
    .int("total_seats must be an integer")
    .positive("total_seats must be greater than 0")
    .max(2_147_483_647, "total_seats exceeds maximum supported capacity"),
  price: z
    .number({ message: "price must be a number" })
    .finite("price must be a valid number")
    .nonnegative("price must be 0 or greater")
    .max(99_999_999.99, "price cannot exceed 99999999.99"),
});

// `.partial()` makes every field from `createEventBodySchema` optional for PATCH updates,
// and `.refine(...)` ensures the client sends at least one recognized updatable field.
export const updateEventBodySchema = createEventBodySchema
  .partial()
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    {
      message:
        "At least one updatable field (title, description, category, date, location, total_seats, price) is required",
    },
  );

export type CreateEventInput = z.infer<typeof createEventBodySchema>;
export type UpdateEventInput = z.infer<typeof updateEventBodySchema>;
