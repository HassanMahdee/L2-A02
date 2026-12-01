/*
 * FILE: modules/auth/auth.service.ts
 *
 * TODO:
 * [ ] [REQUIRED] Define SignupInput, LoginInput, SafeUser, AuthResult types.
 * [ ] [REQUIRED] signup: check duplicate email (409), default role 'attendee', hash password (bcrypt 8-12 rounds), parameterized insert, return user without password.
 * [ ] [REQUIRED] login: fetch user by email, verify password (same 401 message for bad email/password), sign JWT { id, role }, return { token, user }.
 * [ ] [DECISION REQUIRED] Query users table directly via pool or via user.service.ts.
 *
 * FLOW:
 * auth.controller.ts -> auth.service.ts -> config/db.ts (users) -> auth.controller.ts
 *
 * DEPENDS ON:
 * - config/db.ts, config/env.ts, utils/appError.ts
 * - [OPTIONAL] user.service.ts
 *
 * NEXT:
 * - auth.controller.ts
 */
