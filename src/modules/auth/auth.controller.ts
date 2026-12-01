/*
 * FILE: modules/auth/auth.controller.ts
 *
 * TODO:
 * [ ] [REQUIRED] signup: validate { name, email, password, role? } (400), call auth.service.signup, return 201 { success, message, data }.
 * [ ] [REQUIRED] login: validate { email, password } (400), call auth.service.login, return 200 { success, message, data }.
 * [ ] [DECISION REQUIRED / OPTIONAL] Keep { success, message, data } formatting inline here or extract a shared helper into utils/.
 *
 * FLOW:
 * auth.route.ts -> auth.controller.ts -> auth.service.ts -> HTTP Response / error.middleware.ts
 *
 * DEPENDS ON:
 * - auth.service.ts, utils/appError.ts
 *
 * NEXT:
 * - auth.route.ts
 */
