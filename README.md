# EventHive API

A scalable, modular REST API backend for managing community events, ticket reservations with atomic seat-count inventory, and role-based event organization built with **Node.js (ES Modules)**, **TypeScript**, **Express 5**, and **PostgreSQL (`pg`)**.

---

## Submission Links

- **Live Deployment:** [https://l2-a02.onrender.com](https://l2-a02.onrender.com/)
- **Technical Interview Video:** [https://drive.google.com/file/d/166Bbuj_ur47CcAc32z2nDJyUimm7FezQ/view?usp=drivesdk](https://drive.google.com/file/d/166Bbuj_ur47CcAc32z2nDJyUimm7FezQ/view?usp=drivesdk)

---

## Tech Stack & Architecture

- **Runtime:** Node.js (v22+ / v24 LTS) with native ES Modules (`"type": "module"`)
- **Language:** TypeScript (`strict: true`, `module: "nodenext"`, `verbatimModuleSyntax: true`)
- **Framework:** Express 5.x (`route` → `controller` → `service` layered modular architecture)
- **Database:** PostgreSQL (Neon) via native `pg` (`Pool`) with raw parameterized SQL queries (`$1, $2, ...`) and `SELECT ... FOR UPDATE` transactions — no ORM
- **Validation:** Zod schema validation middleware (`[{ field, message }]` error format)
- **Authentication & Security:** `bcrypt` password hashing, stateless JWT authentication (`jsonwebtoken`), RBAC (`attendee` / `organizer`), CORS support, and centralized error handling (`AppError`)

---

## Project Structure

```text
├── .env.example
├── neon.ts
├── package.json
├── tsconfig.json
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middlewares/
    │   ├── auth.middleware.ts
    │   ├── error.middleware.ts
    │   ├── logger.middleware.ts
    │   └── validate.middleware.ts
    ├── types/
    │   ├── auth.types.ts
    │   ├── booking.types.ts
    │   ├── event.types.ts
    │   └── express.d.ts
    ├── utils/
    │   ├── appError.ts
    │   └── sendResponse.ts
    └── modules/
        ├── auth/
        │   ├── auth.controller.ts
        │   ├── auth.route.ts
        │   ├── auth.service.ts
        │   └── auth.validation.ts
        ├── event/
        │   ├── event.controller.ts
        │   ├── event.route.ts
        │   ├── event.service.ts
        │   └── event.validation.ts
        └── booking/
            ├── booking.controller.ts
            ├── booking.route.ts
            ├── booking.service.ts
            └── booking.validation.ts
└── tests/
    └── api.test.mjs
```

---

## Getting Started

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/HassanMahdee/L2-A02.git
cd L2-A02
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | No | `5000` | HTTP server port |
| `DATABASE_URL` | **Yes** | — | Pooled PostgreSQL connection string (`-pooler` on Neon) |
| `DATABASE_URL_UNPOOLED` | No | `DATABASE_URL` | Direct unpooled PostgreSQL URL used once at startup for schema DDL |
| `JWT_SECRET` | **Yes** | — | Secret key for signing and verifying JWTs |
| `JWT_EXPIRES_IN` | No | `7d` | JWT token expiration duration |
| `BCRYPT_SALT_ROUNDS` | No | `10` | Password hash cost factor (`8`–`12`) |
| `CORS_ORIGIN` | No | `*` | Allowed frontend origin(s), comma-separated |

### 3. Build & Run

```bash
# Development mode (hot reload with tsx)
npm run dev

# Build and run integration tests
npm test

# Production build & start
npm run build
npm start
```

At startup, `initDb()` automatically creates the `users`, `events`, and `bookings` tables (with constraints and indexes) if they do not exist.

---

## Database Schema Overview

- **`users`**: `id`, `name`, `email` (`UNIQUE`), `password` (hashed, never returned), `role` (`attendee` | `organizer`, default `attendee`), `created_at`, `updated_at`
- **`events`**: `id`, `title`, `description`, `category`, `date` (`TIMESTAMPTZ`), `location`, `total_seats` (`> 0`), `available_seats` (`0 <= available_seats <= total_seats`), `price` (`NUMERIC(10, 2) >= 0`), `organizer_id` (FK → `users.id`), `created_at`, `updated_at`
- **`bookings`**: `id`, `event_id` (FK → `events.id` `ON DELETE CASCADE`), `attendee_id` (FK → `users.id`), `tickets_booked` (`> 0`), `total_price` (`NUMERIC(10, 2)`), `status` (`confirmed` | `cancelled`, default `confirmed`), `created_at`, `updated_at`

---

## Response Conventions

### Standard Success Response

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

### Standard Error Response

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    {
      "field": "tickets_booked",
      "message": "Must be at least 1"
    }
  ]
}
```

*(Business-rule errors return `{ "success": false, "message": "..." }` without exposing stack traces or raw SQL errors.)*

---

## API Documentation

### Health Check

- **Endpoint:** `GET /`
- **Access:** Public
- **Response (`200 OK`):** Returns database connectivity status, active tables, and PostgreSQL server time.

---

### Authentication Module

#### 1. Register User

- **Endpoint:** `POST /api/v1/auth/signup`
- **Access:** Public
- **Request Body:** (`role` is optional and defaults to `"attendee"`; accepted values: `"attendee"`, `"organizer"`)

  ```json
  {
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "password": "securePassword123",
    "role": "organizer"
  }
  ```

- **Response (`201 Created`):**

  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "data": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer",
      "created_at": "2026-11-15T09:00:00.000Z",
      "updated_at": "2026-11-15T09:00:00.000Z"
    }
  }
  ```

- **Errors:** `400` Validation Error · `409` Email already registered

#### 2. Login User

- **Endpoint:** `POST /api/v1/auth/login`
- **Access:** Public
- **Request Body:**

  ```json
  {
    "email": "sarah@eventhive.com",
    "password": "securePassword123"
  }
  ```

- **Response (`200 OK`):**

  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": {
        "id": 1,
        "name": "Sarah Connor",
        "email": "sarah@eventhive.com",
        "role": "organizer"
      }
    }
  }
  ```

- **Errors:** `400` Validation Error · `401` Invalid email or password

---

### Events Module

> Protected endpoints accept both `Authorization: Bearer <JWT_TOKEN>` and `Authorization: <JWT_TOKEN>`.

#### 3. Create Event

- **Endpoint:** `POST /api/v1/events`
- **Access:** Protected (`organizer` role only)
- **Request Body:**

  ```json
  {
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "price": 1500.00
  }
  ```

- **Response (`201 Created`):** Returns the created event with `available_seats = total_seats` and `organizer_id` extracted from the JWT.
- **Errors:** `400` Validation Error · `401` Unauthorized · `403` Forbidden (non-organizer)

#### 4. Get All Events (Optional Search)

- **Endpoint:** `GET /api/v1/events` or `GET /api/v1/events?search=TypeScript`
- **Access:** Public
- **Rules:** Filters `title` and `description` with case-insensitive `ILIKE` when `search` is provided; sorted newest first (`created_at DESC`). Returns `[]` if none match.
- **Response (`200 OK`):** Array of event objects.

#### 5. Get Single Event by ID

- **Endpoint:** `GET /api/v1/events/:id`
- **Access:** Public
- **Response (`200 OK`):** Event object including nested `organizer: { id, name, email }`.
- **Errors:** `400` Invalid ID · `404` Event not found

#### 6. Update Event

- **Endpoint:** `PATCH /api/v1/events/:id`
- **Access:** Protected (owning `organizer` only)
- **Updatable Fields (at least one required):** `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`
- **Rules:** Updating `total_seats` recalculates `available_seats = new_total_seats - sold_confirmed_tickets` inside a transaction (`400` if negative).
- **Response (`200 OK`):** Updated event object.
- **Errors:** `400` Validation Error / empty body / `total_seats` below sold tickets · `401` Unauthorized · `403` Not owner · `404` Event not found

#### 7. Delete Event

- **Endpoint:** `DELETE /api/v1/events/:id`
- **Access:** Protected (owning `organizer` only)
- **Rules:** Blocked with `400` if any `confirmed` bookings exist. Remaining `cancelled` bookings are removed automatically via `ON DELETE CASCADE`.
- **Response (`200 OK`):** `{ "success": true, "message": "Event deleted successfully", "data": null }`
- **Errors:** `400` Event has confirmed bookings · `401` Unauthorized · `403` Not owner · `404` Event not found

---

### Bookings Module

#### 8. Book Event Tickets

- **Endpoint:** `POST /api/v1/bookings`
- **Access:** Protected (`attendee` or `organizer`)
- **Request Body:**

  ```json
  {
    "event_id": 1,
    "tickets_booked": 2
  }
  ```

- **Rules:** Runs inside a transaction with `FOR UPDATE` row locking: rejects missing events (`404`), organizers booking their own events (`403`), past events (`400`), and insufficient seats (`400`). Calculates `total_price = event.price * tickets_booked` and decrements `available_seats`.
- **Response (`201 Created`):** Created booking record (`status: "confirmed"`).

#### 9. Get User Bookings

- **Endpoint:** `GET /api/v1/bookings`
- **Access:** Protected (any authenticated user)
- **Response (`200 OK`):** Authenticated user's bookings ordered newest first, each containing nested `event: { id, title, date, location }`. Returns `[]` if empty.
- **Errors:** `401` Unauthorized

#### 10. Cancel Booking

- **Endpoint:** `PATCH /api/v1/bookings/:id/cancel`
- **Access:** Protected (booking owner only)
- **Rules:** Rejects missing bookings (`404`), non-owners (`403`), already-cancelled bookings (`409`), and past events (`400`). Updates status to `"cancelled"` and restores `tickets_booked` to the event's `available_seats`.
- **Response (`200 OK`):** Updated booking record (`status: "cancelled"`).
