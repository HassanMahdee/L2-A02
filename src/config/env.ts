import dotenv from "dotenv";
import path from "path";
import type { SignOptions } from "jsonwebtoken";

// Load variables from the root .env file once when the module is imported.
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

function optionalEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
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

function parseSaltRounds(rawRounds: string | undefined): number {
  if (!rawRounds || !rawRounds.trim()) {
    return 10;
  }
  const parsed = Number(rawRounds);
  // Assignment requires bcrypt salt rounds between 8 and 12 (balance security vs CPU speed).
  if (!Number.isInteger(parsed) || parsed < 8 || parsed > 12) {
    throw new Error("BCRYPT_SALT_ROUNDS must be an integer between 8 and 12");
  }
  return parsed;
}

type JwtExpiresIn = Exclude<SignOptions["expiresIn"], undefined>;

function parseJwtExpiresIn(rawValue: string | undefined): JwtExpiresIn {
  const trimmed = rawValue?.trim();
  if (!trimmed) {
    return "7d";
  }
  // Numeric strings (e.g. "3600") represent seconds in jsonwebtoken; strings like "7d" use ms syntax.
  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed);
  }
  return trimmed as JwtExpiresIn;
}

export interface AppConfig {
  readonly port: number;
  readonly databaseUrl: string;
  readonly databaseUrlUnpooled: string | undefined;
  readonly jwtSecret: string;
  readonly jwtExpiresIn: JwtExpiresIn;
  readonly bcryptSaltRounds: number;
  readonly corsOrigin: string | undefined;
}

// Object.freeze prevents accidental runtime edits to config values anywhere in the app.
export const config: AppConfig = Object.freeze({
  port: parsePort(process.env.PORT),
  databaseUrl: requireEnv("DATABASE_URL"),
  databaseUrlUnpooled: optionalEnv("DATABASE_URL_UNPOOLED"),
  jwtSecret: requireEnv("JWT_SECRET"),
  jwtExpiresIn: parseJwtExpiresIn(process.env.JWT_EXPIRES_IN),
  bcryptSaltRounds: parseSaltRounds(process.env.BCRYPT_SALT_ROUNDS),
  corsOrigin: optionalEnv("CORS_ORIGIN"),
});

export default config;
