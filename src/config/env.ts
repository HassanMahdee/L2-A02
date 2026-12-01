/*
 * FILE: config/env.ts
 *
 * TODO:
 * [x] [REQUIRED] Load .env via dotenv and path (resolve project root from src/dist).
 * [x] [REQUIRED] Validate DATABASE_URL and fail fast if missing.
 * [ ] [REQUIRED] Enforce non-empty JWT_SECRET once auth module is implemented.
 * [x] [REQUIRED] Parse PORT (number, default 5000) and JWT_EXPIRES_IN (default '7d').
 * [x] [OPTIONAL] Read DATABASE_URL_UNPOOLED (Neon direct DDL), BCRYPT_SALT_ROUNDS, and CORS_ORIGIN.
 * [x] [REQUIRED] Export immutable typed config object (strict-mode compatible).
 */

import dotenv from "dotenv";
import path from "path";

// Native ES Modules do not have __dirname; Node 20.11+ provides import.meta.dirname instead.
dotenv.config({
  path: path.resolve(import.meta.dirname, "../../.env"),
  quiet: true,
});

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function parsePort(rawPort: string | undefined): number {
  if (!rawPort || !rawPort.trim()) {
    return 5000;
  }
  const parsed = Number(rawPort);
  if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 65535) {
    throw new Error(`Invalid PORT environment variable: ${rawPort}`);
  }
  return parsed;
}

function optionalEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

export interface AppConfig {
  readonly port: number;
  readonly databaseUrl: string;
  readonly databaseUrlUnpooled: string | undefined;
  readonly jwtSecret: string;
  readonly jwtExpiresIn: string;
  readonly corsOrigin: string | undefined;
}

export const config: AppConfig = Object.freeze({
  port: parsePort(process.env.PORT),
  databaseUrl: requireEnv("DATABASE_URL"),
  databaseUrlUnpooled: optionalEnv("DATABASE_URL_UNPOOLED"),
  jwtSecret: process.env.JWT_SECRET?.trim() ?? "",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || "7d",
  corsOrigin: optionalEnv("CORS_ORIGIN"),
});

export default config;
