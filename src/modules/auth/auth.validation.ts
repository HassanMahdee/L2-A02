import { z } from "zod";

/**
 * Beginner's Zod Guide (Auth Validation)
 * --------------------------------------
 * Traditional manual validation forces you to write many `if` checks like:
 *   if (!req.body.email || typeof req.body.email !== "string" || !req.body.email.includes("@")) ...
 * With Zod, you declare the expected shape ONCE. Zod automatically:
 * 1) verifies types, 2) cleans strings (trim / lowercase), 3) reports every bad field cleanly,
 * and 4) generates exact TypeScript types using `z.infer<typeof ...>`.
 */

export const signupBodySchema = z.object({
  // .trim() removes extra spaces ("  Sarah  " -> "Sarah"); .min(1) rejects empty/blank names.
  name: z.string().trim().min(1, "Name is required"),

  // Pipe order matters: first ensure string -> trim spaces -> lowercase -> validate email format.
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Valid email address is required")),

  // Require at least 6 characters so weak 1-char passwords are rejected while test fixtures still work.
  password: z
    .string()
    .min(6, "Password must be at least 6 characters long"),

  // .enum([...]).optional() means `role` may be omitted (defaults to "attendee" in service),
  // but if provided, any value other than "attendee" or "organizer" fails with 400.
  role: z
    .enum(["attendee", "organizer"], {
      message: "Role must be either 'attendee' or 'organizer'",
    })
    .optional(),
});

export const loginBodySchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Valid email address is required")),
  password: z.string().min(1, "Password is required"),
});

// `z.infer` extracts TypeScript types directly from the Zod schemas—no duplicate interfaces needed!
export type SignupInput = z.infer<typeof signupBodySchema>;
export type LoginInput = z.infer<typeof loginBodySchema>;
