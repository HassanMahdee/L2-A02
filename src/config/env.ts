/*
 * FILE: config/env.ts
 *
 * TODO:
 * [ ] [REQUIRED] Load .env via dotenv and path (resolve project root from src/dist).
 * [ ] [REQUIRED] Validate required vars (DATABASE_URL, JWT_SECRET) and fail fast if missing.
 * [ ] [REQUIRED] Parse PORT (number, default e.g. 5000) and JWT_EXPIRES_IN (default '7d').
 * [ ] [OPTIONAL] Read BCRYPT_SALT_ROUNDS (8-12) or CORS_ORIGIN if used.
 * [ ] [REQUIRED] Export immutable typed config object (strict-mode compatible).
 *
 * FLOW:
 * .env -> config/env.ts -> config/db.ts, auth.middleware.ts, auth.service.ts, server.ts
 *
 * DEPENDS ON:
 * - .env / .env.example
 *
 * NEXT:
 * - config/db.ts
 */