import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { pool } from "../../config/db.js";
import config from "../../config/env.js";
import type { UserRole } from "../../types/express.js";
import { AppError } from "../../utils/appError.js";
import type { LoginInput, SignupInput } from "./auth.validation.js";

export interface SafeUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export interface LoginUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResult {
  token: string;
  user: LoginUser;
}

interface UserAuthRow extends LoginUser {
  password: string;
}

export async function signup(input: SignupInput): Promise<SafeUser> {
  // Check duplicate email early to return a clean 409 Conflict (UNIQUE constraint also guards races).
  const existing = await pool.query<{ id: number }>(
    "SELECT id FROM users WHERE email = $1",
    [input.email],
  );
  if (existing.rows.length > 0) {
    throw new AppError("Email already registered", 409);
  }

  const role: UserRole = input.role ?? "attendee";
  const hashedPassword = await bcrypt.hash(
    input.password,
    config.bcryptSaltRounds,
  );

  // Never use SELECT * / RETURNING * on users so the password hash is never exposed by accident.
  const result = await pool.query<SafeUser>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [input.name, input.email, hashedPassword, role],
  );

  const createdUser = result.rows[0];
  if (!createdUser) {
    throw new AppError("Failed to register user", 500);
  }

  return createdUser;
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const result = await pool.query<UserAuthRow>(
    `SELECT id, name, email, password, role
     FROM users
     WHERE email = $1`,
    [input.email],
  );

  const user = result.rows[0];
  // Security: return the exact same 401 message whether the email doesn't exist or the password
  // is wrong, so attackers cannot guess which emails are registered.
  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.password);
  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  // Per spec, JWT payload carries strictly { id, role } (Option 1: single stateless JWT).
  const token = jwt.sign({ id: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}
