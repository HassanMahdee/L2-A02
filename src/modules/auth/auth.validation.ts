import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Valid email address is required"));

export const signupBodySchema = z.object({

  name: z.string().trim().min(1, "Name is required"),
  email: emailSchema,

  password: z
    .string()
    .min(6, "Password must be at least 6 characters long"),

  role: z
    .enum(["attendee", "organizer"], {
      message: "Role must be either 'attendee' or 'organizer'",
    })
    .optional(),
});

export const loginBodySchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export type SignupInput = z.infer<typeof signupBodySchema>;
export type LoginInput = z.infer<typeof loginBodySchema>;
