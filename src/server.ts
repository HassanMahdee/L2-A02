/*
 * FILE: server.ts
 *
 * TODO:
 * [ ] [REQUIRED] Load env config before DB/app startup.
 * [ ] [REQUIRED] Await initDb() before starting the listener; exit non-zero on failure.
 * [ ] [REQUIRED] Start Express app on configured PORT.
 * [ ] [OPTIONAL] Handle SIGINT/SIGTERM to close server and DB pool cleanly.
 *
 * FLOW:
 * config/env.ts -> config/db.ts (initDb) -> app.ts -> HTTP Listener
 *
 * DEPENDS ON:
 * - config/env.ts
 * - config/db.ts
 * - app.ts
 */
