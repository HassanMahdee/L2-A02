/*
 * FILE: modules/user/user.service.ts
 *
 * TODO:
 * [ ] [DECISION REQUIRED] Choose: keep as internal users-table helper for auth.service.ts & event.service.ts, OR delete if queries stay in those services.
 * [ ] [OPTIONAL] If kept internal: parameterized findUserByEmail, createUser (no password returned), findOrganizerSummaryById ({ id, name, email }).
 *
 * FLOW (if kept internal):
 * auth.service.ts / event.service.ts -> user.service.ts -> config/db.ts (users)
 *
 * DEPENDS ON:
 * - config/db.ts
 */
