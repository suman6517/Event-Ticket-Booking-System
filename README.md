# Tixora — Event Ticket Booking System

Tixora is a full-stack web application for discovering events and booking
tickets. Visitors can browse and search events, create an account, book
tickets with instant confirmation, and manage their bookings. Administrators
manage the whole event catalog: creating events, editing details, adding
seats, and safely removing events that have no bookings.

This project was built in two parts. The backend is an Express + MySQL API
with JWT authentication, role-based authorization, and transactional booking
logic. The frontend is a React + Vite single-page application that talks to
that API. The work was done feature by feature, test-first, so the system
behaves correctly in the difficult cases too — for example, two people
trying to book the last seats at the same time, or an admin trying to delete
an event that already has bookings.

**Repository:** <https://github.com/suman6517/Event-Ticket-Booking-System>

> **No payment gateway is integrated.** Booking confirms immediately and
> reserves seats. No real payment is processed anywhere in this project,
> and the interface says so honestly.

## Table of contents

- [1. Project overview](#1-project-overview)
- [2. Prerequisites](#2-prerequisites)
- [3. Backend installation](#3-backend-installation)
- [4. Admin account setup](#4-admin-account-setup)
- [5. Frontend installation](#5-frontend-installation)
- [6. Database design and backend architecture](#6-database-design-and-backend-architecture)
- [7. Frontend architecture](#7-frontend-architecture)
- [8. Complete API documentation](#8-complete-api-documentation)
- [9. Booking workflow](#9-booking-workflow)
- [10. Testing](#10-testing)
- [11. Environment variables](#11-environment-variables)
- [12. Troubleshooting](#12-troubleshooting)
- [13. Screenshots](#13-screenshots)
- [14. My AI usage and development process](#14-my-ai-usage-and-development-process)
- [15. Future improvements](#15-future-improvements)
- [16. Final assessment checklist](#16-final-assessment-checklist)
- [17. Contribution and license](#17-contribution-and-license)

## 1. Project overview

### What Tixora does

Tixora lets people find events happening around them, see the details
(name, venue, date, price, remaining seats), and book tickets in a few
clicks. Each booking is stored with its own price snapshot, so later price
changes never rewrite history. Users can cancel eligible bookings, which
returns their seats to the event. Administrators keep the catalog healthy:
publishing events, fixing details, topping up seats, and removing events
that have no bookings.

### Who uses it

- **Guests** can browse, search, and view event details without an account.
- **USER** accounts can book tickets, see booking confirmation, view their
  booking history and upcoming tickets, and cancel eligible bookings.
- **ADMIN** accounts additionally manage the full catalog from the admin
  dashboard.

### Main features

**For users**

- Registration and login with a session that survives page refreshes
- Event discovery with search and filters (name, venue, category, date
  range, price range — all combinable, via the backend search API)
- Event details with live availability
- Ticket booking with quantity selection and instant confirmation
- Booking history (confirmed and cancelled), upcoming tickets, and
  statistics on the user dashboard
- Owner-only cancellation that restores seats atomically

**For administrators**

- Dashboard statistics: total, upcoming, and past events, sold-out upcoming
  events, and available seats
- Create, edit, and delete events through validated forms
- Add seats with an atomic increment (never replaces the current count)
- Search/manage the catalog; deletion is blocked with HTTP 409 when
  bookings exist, protecting booking history

## 2. Prerequisites

Install these before setting the project up:

| Software     | Why it is needed                                                        | Checked with            |
| ------------ | ----------------------------------------------------------------------- | ----------------------- |
| Git          | Clone and work with the repository                                      | `git --version`         |
| Node.js + npm | Run the backend and the frontend build tooling                       | `node -v`, `npm -v`     |
| Docker Desktop (or Docker Engine) | Run MySQL 8.4 in a container using the included Compose file | `docker --version`, `docker compose version` |
| MySQL 8.4    | Only needed if you do **not** use Docker; the Compose file provides it | —                       |

This project was developed and tested on Node.js v24. Use a current
LTS release of Node (the frontend tooling, Vite 8, requires a recent
Node 20+/22+). You do not need a separate MySQL install if Docker works
on your machine — `docker-compose.yml` in the repository root starts an
official `mysql:8.4` container named `incubyte-mysql`. If you prefer your
own MySQL, make sure a database and user exist matching your
`backend/.env` values (see Step 5 below).

Check your versions:

```bash
node -v
npm -v
git --version
docker --version
docker compose version
```

## 3. Backend installation

Follow these steps in order. They take you from a fresh clone to a running
API connected to a migrated MySQL database.

### Step 1: Clone the repository

```bash
git clone https://github.com/suman6517/Event-Ticket-Booking-System.git
cd Event-Ticket-Booking-System
```

### Step 2: Create the root environment file (for Docker Compose)

The Compose file reads two variables from a `.env` file in the repository
root: the MySQL root password and the application user's password.

```bash
cp .env.example .env
```

Open the new root `.env` and replace both placeholders with your own local
values, for example:

```ini
DB_ROOT_PASSWORD=put-a-local-root-password-here
DB_PASSWORD=put-a-local-app-password-here
```

The `DB_PASSWORD` you choose here must match `DB_PASSWORD` in
`backend/.env` (Step 4), because Compose creates the MySQL user with this
password. Never commit either file — both are git-ignored.

### Step 3: Start MySQL using Docker

From the repository root:

```bash
docker compose up -d
docker ps
```

Plain-English summary of what that starts (from `docker-compose.yml`):
a single container named **`incubyte-mysql`** running the official
`mysql:8.4` image, restarting automatically, publishing MySQL on host port
**3307** (mapped to container port 3306), storing data in the
`mysql_data` volume, and health-checking itself with `mysqladmin ping`
every 10 seconds. Compose also creates the `event_booking` database and
the `event_user` account automatically.

`docker ps` should list `incubyte-mysql` with status like `Up … (healthy)`
once MySQL is ready. If you use your own MySQL instead, make sure it is
running and reachable at the host/port in your `backend/.env`.

### Step 4: Install backend dependencies

```bash
cd backend
npm install
```

### Step 5: Configure backend environment variables

```bash
cp .env.example .env
```

Edit `backend/.env`. The example file ships safe placeholder values so the
project parses, but you must replace the secrets yourself:

| Variable       | Purpose                                                                 | Example in `.env.example`      | Required |
| -------------- | ----------------------------------------------------------------------- | ------------------------------ | -------- |
| `PORT`         | Port the API listens on                                                 | `5001`                         | No (server defaults to 5000 if unset) |
| `NODE_ENV`     | `development` locally; `production` hides internal error details        | `development`                  | No       |
| `DB_HOST`      | MySQL host. With Docker Compose on the same machine: `127.0.0.1`        | `127.0.0.1`                    | Yes      |
| `DB_PORT`      | MySQL port **on your machine** (Compose maps `3307:3306`)               | `3307`                         | Yes      |
| `DB_NAME`      | Main application database                                               | `event_booking`                | Yes      |
| `DB_TEST_NAME` | Dedicated test database                                                 | `event_booking_test`           | Yes (for tests) |
| `DB_USER`      | MySQL user (created by Compose as `event_user`)                         | `event_user`                   | Yes      |
| `DB_PASSWORD`  | MySQL user password — must match the root `.env` used by Compose        | `change_me`                    | Yes      |
| `JWT_SECRET`   | Secret used to sign login tokens. Generate your own long random value, never reuse the placeholder | `change_me` | Yes |
| `JWT_EXPIRES_IN` | Token lifetime                                                      | `1h`                           | No       |
| `CORS_ORIGINS` | Comma-separated browser origins allowed to call the API                 | `http://localhost:5173,http://127.0.0.1:5173` | No (defaults to local Vite origins) |

Generate a JWT secret locally (the output is yours to keep private):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

`backend/.env` (real values) stays on your machine and is git-ignored.
`backend/.env.example` is the tracked template — that is the only env file
that belongs in Git.

### Step 6: Understand the two databases

This project uses **two separate databases** on purpose:

- **`event_booking`** — the real application database. The backend uses it
  whenever you run the server normally. It holds the application’s users,
  events, and bookings.
- **`event_booking_test`** — a dedicated database used **exclusively** by
  the automated tests. It must never contain or modify production
  application data.

> ⚠️ **Warning:** never run the automated test suite, test cleanup, or
> test migrations against `event_booking`. The test helper
> (`backend/tests/helpers/testDatabase.js`) refuses to run unless the
> database name ends with `_test`, and all test commands in this README
> are wired to the test database. Keep it that way.

If Docker Compose created your MySQL, `event_booking` already exists.
Create the test database once (and grant the app user access, including
the `REFERENCES` privilege so booking foreign keys can be created and
verified):

```bash
docker exec -it incubyte-mysql mysql -u root -p
```

```sql
CREATE DATABASE IF NOT EXISTS event_booking_test;
GRANT ALL PRIVILEGES ON event_booking_test.* TO 'event_user'@'%';
FLUSH PRIVILEGES;
EXIT;
```

(Enter the root password from your root `.env` when prompted. Adjust the
user/host if your setup differs.)

### Step 7: Prepare and migrate the application database

Schema changes are managed by version-controlled migrations in
`backend/migrations/`, applied by the included runner
(`backend/scripts/migrate.js`), which records applied migrations in a
`SequelizeMeta` table:

```bash
cd backend
npm run db:migrate:status   # see what is already applied (first run: all pending)
npm run db:migrate          # apply pending migrations to DB_NAME (event_booking)
npm run db:migrate:status   # verify: all three migrations now "up"
```

This creates the `users`, `events`, and `bookings` tables (see
[Database design](#6-database-design-and-backend-architecture)). Use
migrations instead of `sync({ force: true })`: force-sync drops and
recreates tables, destroying data, and cannot evolve a live schema
safely. Roll back the most recent migration with `npm run db:migrate:undo`
(only on databases you own).

### Step 8: Start the backend

```bash
npm start
```

or, with auto-restart while developing:

```bash
npm run dev
```

The server connects to MySQL first and only then starts listening
(`backend/src/server.js`). With the example configuration it runs on
<http://127.0.0.1:5001>.

### Step 9: Verify the backend

Open <http://127.0.0.1:5001/api/health> in a browser, or run:

```bash
curl http://127.0.0.1:5001/api/health
```

A healthy backend answers:

```json
{ "success": true, "message": "Event Ticket Booking API is running" }
```

## 4. Admin account setup

Public registration **intentionally always creates `USER` accounts** —
nobody can register themselves as an admin through the API. To use the
Admin Dashboard locally, register normally and then promote that one
account directly in your **local application database**. This is a trusted
database-administration operation: do it only on your own machine/database,
never casually on a deployed production system.

### Step 1: Register a normal account

Start the backend (Step 8 above) and the frontend (Section 5), open
<http://localhost:5173/register>, and register with an email and password.
The new account has role `USER`.

### Step 2: Open MySQL inside the Docker container

First confirm the real container name:

```bash
docker ps
```

The Compose file names it `incubyte-mysql`. Connect as root (you will be
prompted for the root password from your root `.env`):

```bash
docker exec -it incubyte-mysql mysql -u root -p
```

If your container has a different name, use the name from `docker ps`
instead of `incubyte-mysql`.

### Step 3: Select the application database

```sql
SHOW DATABASES;
USE event_booking;
SHOW TABLES;
```

This is the local application database — **not** `event_booking_test`.

### Step 4: Find the registered account

```sql
SELECT id, email, role FROM users;
```

Find the row with the email you just registered. Its role should be `USER`.

### Step 5: Promote the account to ADMIN

```sql
UPDATE users
SET role = 'ADMIN'
WHERE email = 'your-email@example.com';
```

Replace `your-email@example.com` with the actual registered email. Only an
authorized local developer/administrator should run this.

### Step 6: Verify the role

```sql
SELECT id, email, role
FROM users
WHERE email = 'your-email@example.com';
```

`role` should now read `ADMIN`.

### Step 7: Exit MySQL

```sql
EXIT;
```

### Step 8: Log in again and open the Admin Dashboard

Logging in again is required: the JWT contains the user’s role, so any
token issued before the promotion still says `USER`. A fresh login issues
a token with the `ADMIN` role.

1. Go to <http://localhost:5173/login> and log in with the same email and
   password.
2. Open <http://localhost:5173/admin>. The Admin Dashboard should now be
   accessible, and the navbar shows an **Admin** link.

> ⚠️ **Security warning:** never expose the MySQL root password, never
> commit local credentials, and do not use this manual SQL procedure on a
> deployed production account without proper authorization. Do not change
> the public registration endpoint to let users choose their own role —
> that would let anyone create an administrator.

## 5. Frontend installation

The frontend runs in a **second terminal** while the backend keeps running
in the first one.

### Step 1: Open a second terminal and go to `frontend/`

```bash
cd frontend
```

### Step 2: Install dependencies

```bash
npm install
```

### Step 3: Configure the frontend environment

```bash
cp .env.example .env.local
```

`frontend/.env.example` contains one variable:

```ini
VITE_API_BASE_URL=http://127.0.0.1:5001/api
```

It tells the app where the backend API lives. Keep the port in sync with
your backend `PORT` (5001 in the example). Vite reads `.env.local` at
startup, so restart `npm run dev` after changing it.

### Step 4: Start the frontend

```bash
npm run dev
```

Open <http://localhost:5173>. The backend must still be running — the
frontend has no data of its own.

### Step 5: Build and preview the production frontend

```bash
npm run build     # creates an optimized static build in frontend/dist/
npm run preview   # serves that build locally for a final check
```

### Step 6: Understand CORS in simple terms

Browsers stop pages from calling other origins (protocol + host + port)
unless the server explicitly allows it. The frontend (`localhost:5173`)
and the API (`127.0.0.1:5001`) are different origins, so the backend sends
CORS headers listing which origins may call it:

- Allowed by default: `http://localhost:5173` and
  `http://127.0.0.1:5173` (the local Vite origins — note browsers treat
  `localhost` and `127.0.0.1` as different origins, so both are listed).
- Allowed methods: `GET, POST, PUT, DELETE, OPTIONS`; allowed headers:
  `Content-Type` and `Authorization`.
- `OPTIONS` preflight requests are answered by the CORS middleware before
  routing, which is what makes authenticated browser calls (they carry an
  `Authorization` header) work at all.
- To allow a deployed frontend domain, set `CORS_ORIGINS` in
  `backend/.env` to a comma-separated allowlist and restart the backend.
  There is deliberately no wildcard (`*`) origin.
- Tools like Postman and curl ignore CORS, which is why the API can work
  in Postman while browser login fails when CORS is misconfigured — that
  exact symptom is how a missing CORS setup was found during development.

### How frontend authentication works

- One shared Axios instance holds the API base URL. A request interceptor
  attaches `Authorization: Bearer <token>` from storage on every call; a
  response interceptor clears the session and redirects to `/login` on
  `401` for regular API calls (auth-endpoint `401`s are handled inline to
  avoid redirect loops).
- `AuthContext` keeps `token`, `user`, and an `isLoading` flag. On a page
  refresh it restores the saved token optimistically, then verifies it
  with `GET /api/auth/me`: success refreshes the user/role from the
  backend; a `401` clears the invalid session; transient network errors
  keep it.
- `ProtectedRoute` shows a restoring-session loader while verification
  runs, sends guests to `/login` (remembering the intended page), and
  sends non-admins away from `/admin` to `/dashboard`. This only controls
  what the browser displays — the backend re-checks authentication and
  roles on every API call.

## 6. Database design and backend architecture

### Tables

**Users (`users`)** — `id` (PK, auto-increment), `email` (unique via a
unique index), `password` (bcrypt hash, never plain text), `role`
(`USER`/`ADMIN`, default `USER`).

**Events (`events`)** — `id` (PK), `eventCode` (unique), `name`, `venue`,
`category`, `dateTime`, `ticketPrice` (`DECIMAL(10,2)`), `availableSeats`.
There is no image column; the frontend renders category-based visuals.

**Bookings (`bookings`)** — `id` (PK), `userId` (FK → `users.id`),
`eventId` (FK → `events.id`), `tickets`, `totalPrice` (`DECIMAL(10,2)`),
`bookedAt` (`DATETIME(3)`), `status` (`confirmed`/`cancelled`, default
`confirmed`). `totalPrice` is a **snapshot**: it is calculated from the
ticket price at booking time and stored, so later price edits never
rewrite what a past booking cost.

```mermaid
erDiagram
    users ||--o{ bookings : "has many"
    events ||--o{ bookings : "has many"
    users {
        int id PK
        string email UK
        string password
        enum role
    }
    events {
        int id PK
        string eventCode UK
        string name
        string venue
        string category
        datetime dateTime
        decimal ticketPrice
        int availableSeats
    }
    bookings {
        int id PK
        int userId FK
        int eventId FK
        int tickets
        decimal totalPrice
        datetime bookedAt
        enum status
    }
```

Foreign keys use **`ON DELETE RESTRICT`** and **`ON UPDATE CASCADE`**:
deleting a user or event that still has bookings is rejected by the
database. That is intentional — bookings are historical records (who
booked what, when, at what price), so event deletion returns HTTP 409
instead of destroying or orphaning them. This matches the Sequelize
associations in `backend/src/models/Booking.js` and is enforced
identically by the migrations.

### Backend architecture

Requests flow through thin, single-purpose layers:

```text
Routes → Middleware → Controllers → Services → Repositories → Models → MySQL
```

| Layer        | Files                          | Responsibility                                                                 |
| ------------ | ------------------------------ | ------------------------------------------------------------------------------ |
| Routes       | `src/routes/`                  | URLs, middleware wiring, Joi validation schemas                               |
| Middleware   | `src/middleware/`              | JWT authentication, role authorization, request validation, centralized errors |
| Controllers  | `src/controllers/`             | Parse HTTP input, call services, shape `{success, message, data}` responses   |
| Services     | `src/services/`                | Business rules and transactions (booking, cancellation, conflicts)            |
| Repositories | `src/repositories/`            | Sequelize queries only                                                        |
| Models       | `src/models/`                  | Table definitions, validations, associations                                  |
| Mappers      | `src/mappers/`                 | Convert records to public response fields (no passwords/internal columns)     |

For example, booking flows the same way end to end: the route attaches
`authenticate` and Joi validation → the controller reads the verified user
and ticket count → the service opens a transaction, locks the event row
with `SELECT … FOR UPDATE`, re-reads availability, creates the booking
with its price snapshot, and decrements seats → commit → `201` with the
public booking. Registration forces role `USER` in the service layer so a
client can never choose a role. Expected failures are thrown as
`AppError(message, status)` and formatted centrally; unexpected errors
become a generic `500` without leaking SQL details (in production).

## 7. Frontend architecture

React + Vite with React Router. State that matters is small and explicit:

- **API modules** (`src/api/`): `axios.js` (shared instance + interceptors),
  `auth.js`, `events.js`, `bookings.js` — each function maps to one backend
  endpoint and unwraps `{success, message, data}`.
- **Auth state** (`src/context/AuthContext.jsx`, `src/hooks/useAuth.js`,
  `src/utils/tokenStorage.js`): token/user in `localStorage`, restored and
  re-verified with `/auth/me` on load; logout clears both.
- **Routing** (`src/routes/AppRoutes.jsx`): public pages, authenticated
  pages behind `ProtectedRoute`, admin page behind
  `ProtectedRoute roles=["ADMIN"]`. The layout shell
  (`src/layouts/AppLayout.jsx`) provides the auth-aware `Navbar` and
  `Footer` on every page.

| Route                     | Page                                  | Access        |
| ------------------------- | ------------------------------------- | ------------- |
| `/`                       | Landing (hero search, categories)     | Public        |
| `/login`, `/register`     | Auth forms with validation + errors   | Public        |
| `/events`                 | Discovery: grid + filters in the URL  | Public        |
| `/events/:id`             | Event details + Book Tickets entry    | Public        |
| `/dashboard`              | Stats, tabs: Overview / My Bookings / Upcoming Tickets, cancellation | JWT |
| `/events/:id/book`        | Quantity selection + confirm booking  | JWT           |
| `/booking/success/:id`    | Booking confirmation                  | JWT           |
| `/admin`                  | Stats, event table, create/edit/delete/add-seats dialogs | ADMIN |

Pages consistently implement loading skeletons/spinners, empty states,
and error panels with retry, and they display backend error messages
rather than inventing their own. The interface is responsive (mobile
menu, stacked forms/cards, scrollable admin table, bottom-sheet dialogs
on small screens) using Tailwind CSS utilities and the theme defined in
`frontend/src/index.css`, with Lucide icons.

Available-seat numbers, prices, histories, and statistics always come
from backend responses — the frontend never computes authoritative seat
counts or booking state on its own (it only formats values and derives
display groupings such as “upcoming” from returned bookings).

## 8. Complete API documentation

Base URL examples below use `http://127.0.0.1:5001/api`. Success bodies use
`{ "success": true, "message": "...", "data": { ... } }`; errors use
`{ "success": false, "message": "..." }`.

### Authentication

**`POST /api/auth/register`** — public. Creates a `USER` account.

```json
{ "email": "user@example.com", "password": "Password123" }
```

→ `201` `{ "success": true, "message": "User registered successfully", "data": { "user": { "id": 1, "email": "user@example.com", "role": "USER" } } }`.
Errors: `400` invalid email/weak password, `409` “Email is already registered”.

**`POST /api/auth/login`** — public.

```json
{ "email": "user@example.com", "password": "Password123" }
```

→ `200` `{ "success": true, "message": "Login successful", "data": { "token": "<JWT>", "user": { "id": 1, "email": "user@example.com", "role": "USER" } } }`.
Errors: `400` invalid input, `401` “Invalid email or password”.

**`GET /api/auth/me`** — JWT required (`Authorization: Bearer <token>`).
→ `200` `{ "success": true, "message": "Current user retrieved successfully", "data": { "user": { ... } } }`.
Errors: `401` missing/invalid token.

### Events

Public event object: `id, eventCode, name, venue, category, dateTime,
ticketPrice, availableSeats`.

**`POST /api/events`** — ADMIN. Body (all required): `eventCode`, `name`,
`venue`, `category`, `dateTime` (future ISO), `ticketPrice` (positive),
`availableSeats` (positive integer).
→ `201` with `data.event`. Errors: `400` validation, `401`/`403` auth,
`409` “Event code already exists”.

**`GET /api/events`** — public. → `200` with `data.events` (possibly empty).

**`GET /api/events/search`** — public. Query params: `name`, `venue`
(partial, case-insensitive), `category` (exact), `startDate`, `endDate`
(inclusive ISO dates), `minPrice`, `maxPrice` (inclusive, 0 allowed).
Filters combine with AND. → `200` with `data.events` (empty array when
nothing matches). Errors: `400` for invalid dates/numbers, negative
prices, `startDate` after `endDate`, or `minPrice` above `maxPrice`.
Example: `GET /api/events/search?name=java&category=conference&minPrice=20&maxPrice=100`.

**`GET /api/events/:id`** — public. → `200` with `data.event`.
Errors: `400` invalid id, `404` “Event not found”.

**`PUT /api/events/:id`** — ADMIN. Partial update: any subset of the create
fields (at least one). → `200` with the updated `data.event`.
Errors: `400` (including a past `dateTime`), `401`/`403`, `404`,
`409` duplicate `eventCode`.

**`DELETE /api/events/:id`** — ADMIN.
→ `200` `{ "success": true, "message": "Event deleted successfully" }`.
Errors: `404` missing event; **`409` “Cannot delete this event because
existing bookings are associated with it.”** when bookings exist (the
event and bookings are left untouched).

**`POST /api/events/:id/add-seats`** — ADMIN. Body: `{ "seats": 50 }`
(positive integer). Seats are **added** to the current count atomically.
→ `200` with the updated `data.event`. Errors: `400` invalid seats,
`401`/`403`, `404`.

### Bookings

Public booking object: `id, tickets, totalPrice, bookedAt, status, event`
(`event` is the public event, already reflecting post-booking seats).

**`POST /api/events/:id/book`** — JWT required. Body: `{ "tickets": 2 }`.
→ `201` `{ "success": true, "message": "Tickets booked successfully", "data": { "booking": { ... } } }`.
Errors: `400` invalid quantity / “Event is sold out” / “Not enough available
seats” / “Event has already started”, `401`, `404` event not found.

**`GET /api/bookings/me`** — JWT required. Returns only the caller’s
bookings (confirmed and cancelled) with event details; any client-supplied
user id is ignored. → `200` with `data.bookings` (empty array when none).

**`POST /api/bookings/:id/cancel`** — JWT, booking owner only.
→ `200` `{ "success": true, "message": "Booking cancelled successfully", "data": { "booking": { ...status: "cancelled"... } } }`;
seats are restored in the same transaction and the record stays in history.
Errors: `400` “Booking is already cancelled” / “Event has already started”,
`401`, `403` not the owner, `404` booking not found.

**`GET /api/health`** — public. → `200` `{ "success": true, "message": "Event Ticket Booking API is running" }`.

Status-code guide: `400` bad input/business rule, `401` unauthenticated,
`403` authenticated but not allowed, `404` not found, `409` conflict
(duplicates, booking-protected deletion).

## 9. Booking workflow

1. The user discovers an event on the landing page or `/events` (searching
   and filtering on the backend), then opens its details page.
2. On the booking page they choose a ticket quantity (minimum 1, maximum =
   available seats) and review the live total (`ticketPrice × tickets`).
3. Confirming posts to `POST /api/events/:id/book`. Inside one MySQL
   transaction the backend locks the event row, re-checks existence,
   future start, and availability, stores the booking with its
   **price snapshot**, decreases `availableSeats`, and commits.
4. The confirmation page shows the returned booking (id, event, tickets,
   total, booked-at, status). Refreshing it re-fetches the user’s bookings
   and finds this one again.
5. The booking appears in the dashboard history and, while the event is
   upcoming, in Upcoming Tickets.
6. Cancelling (owner-only, before start, confirmed only) flips the status
   to `cancelled` and restores the seats atomically; the booking remains
   in history. Cancelling twice, cancelling after start, sold-out and
   insufficient-seat bookings are all rejected with clear `400`s, and
   concurrent requests cannot oversell an event or double-restore seats.

No payment gateway is integrated: confirming a booking reserves seats
immediately and no money moves.

## 10. Testing

### How the backend tests are organised

- **Framework:** Jest + Supertest (`backend/package.json`: `npm test`
  runs `jest --runInBand`, so suites execute sequentially against one
  database).
- **Test database safety:** every integration suite first requires
  `tests/helpers/testDatabase.js`, which points `DB_NAME` at
  `DB_TEST_NAME` and refuses to run unless the name ends in `_test`.
  Suites clean up with scoped deletes (bookings before parent rows) and
  never use force-sync, drops, or truncation. Tests therefore run only
  against `event_booking_test`, never the production database.
- **Schema preparation:** the test schema is created/kept in step by the
  same migrations (`npm run db:migrate:test`); suites also call plain
  `sync()` as a no-op safety net on existing tables. Foreign-key
  behaviour in tests requires the app user to hold `REFERENCES` on the
  test database (see Backend setup, Step 6).
- **Coverage:** auth (register/login/me), authentication and authorization
  middleware, event model rules, event CRUD, search/filtering, add-seats
  (including concurrency), booking (validation, availability, price
  snapshots, concurrent oversell protection, rollback behaviour),
  history isolation, cancellation (ownership, double-cancel, seat
  restoration, concurrent cancels), booking-safe deletion (409), CORS
  (origins + preflight), health, validation middleware, and centralized
  error handling.

### Run the tests

```bash
docker compose up -d            # from the repository root: start MySQL
cd backend
npm install                     # first time only
npm run db:migrate:test         # prepare event_booking_test via migrations
npm run db:migrate:status:test  # optional: confirm test migrations are up
npm test                        # full suite (299 tests)
npm test 2>&1 | tee test-report.txt   # macOS/Linux: also save the output
```

`test-report.txt` is created in `backend/`; the summary (`Test Suites:` /
`Tests:` lines near the end) is the result to quote.

> ⚠️ Never run `npm test` against `event_booking`, and never point
> `DB_TEST_NAME` at a non-test database. The helper exists precisely to
> make that mistake impossible.

### Actual results from the latest verification run

Run at the time of writing this README (fresh execution, test database):

```text
Test Suites: 23 passed, 23 total
Tests:       299 passed, 299 total
Time:        ~17s
```

Frontend build (same run):

```text
npm run build  ✓ 2316 modules transformed, production bundle created
```

Scripted end-to-end workflow checks (user journey, admin journey, and
security probes against the test backend — kept separate from the Jest
counts above) also passed 28/28 during the final audit. Visual browser
verification of the frontend was done manually by the developer during
development; automated UI tests are not configured in this project.

## 11. Environment variables

### Backend (`backend/.env`)

| Variable       | Required | Purpose                                             |
| -------------- | -------- | --------------------------------------------------- |
| `PORT`         | No       | API listen port (example `5001`; server default 5000) |
| `NODE_ENV`     | No       | `production` hides internal error details           |
| `DB_HOST`      | Yes      | MySQL host                                          |
| `DB_PORT`      | Yes      | MySQL port on your machine (Compose: `3307`)        |
| `DB_NAME`      | Yes      | Application database (`event_booking`)              |
| `DB_TEST_NAME` | Yes      | Test database (`event_booking_test`, must end `_test`) |
| `DB_USER`      | Yes      | MySQL user                                          |
| `DB_PASSWORD`  | Yes      | MySQL user password (match root `.env` for Compose) |
| `JWT_SECRET`   | Yes      | Token signing secret — generate your own, never commit |
| `JWT_EXPIRES_IN` | No     | Token lifetime (example `1h`)                       |
| `CORS_ORIGINS` | No       | Comma-separated allowed browser origins             |

### Repository root (`.env`, used only by Docker Compose)

| Variable          | Required | Purpose                              |
| ----------------- | -------- | ------------------------------------ |
| `DB_ROOT_PASSWORD`| Yes (Docker) | MySQL root password for the Compose container |
| `DB_PASSWORD`     | Yes (Docker) | App user password; must match `backend/.env` |

### Frontend (`frontend/.env.local`)

| Variable            | Required | Purpose                          |
| ------------------- | -------- | -------------------------------- |
| `VITE_API_BASE_URL` | No       | Backend API base URL (falls back to `http://127.0.0.1:5001/api`) |

## 12. Troubleshooting

- **MySQL connection refused** — MySQL is not running, or `DB_HOST`/`DB_PORT`
  point elsewhere. With Compose, run `docker ps` and `docker compose up -d`
  from the repository root; remember the host port is `3307`, not `3306`.
- **Database does not exist** — Compose creates `event_booking`
  automatically. Still missing? Create it, and create `event_booking_test`
  for tests (Backend setup Step 6). Check `DB_NAME` spelling in `.env`.
- **Migration errors** — check `npm run db:migrate:status` first. If a
  table already exists from a manual experiment, inspect it before doing
  anything destructive; do not drop production tables to “fix” a migration.
- **JWT secret missing** — login fails and protected routes reject tokens.
  Set a real `JWT_SECRET` in `backend/.env` and restart the backend. (If
  the secret changes, previously issued tokens stop validating — users
  just log in again.)
- **CORS errors in the browser** — the page origin is not allowlisted.
  Local Vite origins are allowed by default; for anything else set
  `CORS_ORIGINS` in `backend/.env` (comma-separated, exact origins) and
  restart. Remember `localhost` ≠ `127.0.0.1` to a browser.
- **Frontend cannot reach the backend** — backend not running, wrong port
  in `VITE_API_BASE_URL`, or Vite started before `.env.local` existed.
  Restart both servers after env changes.
- **Port already in use** — another process holds `5001` or `5173`. Stop
  it, or change `PORT` (backend, plus `VITE_API_BASE_URL`/`CORS_ORIGINS`)
  or accept Vite’s next free port and add that origin to `CORS_ORIGINS`.
- **401 Unauthorized** — missing/expired/invalid token. Log in again;
  check the frontend is calling the same backend that issued the token.
- **403 Forbidden** — logged in, but the role or ownership is wrong (admin
  endpoints, or cancelling someone else’s booking).
- **409 Conflict on event deletion** — expected when bookings exist
  (including cancelled ones). The event is protected by design; see the
  Admin account setup section for how accounts are managed.
- **`npm install` problems** — remove `node_modules` (and
  `package-lock.json` if it is corrupted) in the affected folder and run
  `npm install` again with a current Node LTS.

## 13. Screenshots

Captured screenshots live in `docs/screenshots/`:

### Landing page

![Landing page](docs/screenshots/home.png)

### Registration

![Registration page](docs/screenshots/register.png)

### Login

![Login page](docs/screenshots/login.png)

### Booking confirmation

![Booking confirmation](docs/screenshots/booking-success.png)

### User dashboard

![User dashboard](docs/screenshots/user-dashboard.png)

### Admin dashboard

![Admin dashboard](docs/screenshots/admin-dashboard.png)

### Still to capture

Add these files to `docs/screenshots/` and replace each line below with a
normal image link (for example
`![Event discovery](docs/screenshots/event-discovery.png)`):

- [ ] Event discovery page → `docs/screenshots/event-discovery.png`
- [ ] Event search/filter in use → `docs/screenshots/event-search-filter.png`
- [ ] Event details page → `docs/screenshots/event-details.png`
- [ ] Ticket booking page → `docs/screenshots/ticket-booking.png`
- [ ] Booking history tab → `docs/screenshots/booking-history.png`
- [ ] Upcoming tickets tab → `docs/screenshots/upcoming-tickets.png`
- [ ] Cancellation dialog → `docs/screenshots/cancellation-dialog.png`
- [ ] Create event dialog → `docs/screenshots/create-event.png`
- [ ] Edit event dialog → `docs/screenshots/edit-event.png`
- [ ] Add seats dialog → `docs/screenshots/add-seats.png`
- [ ] Delete event confirmation → `docs/screenshots/delete-event.png`

## 14. My AI usage and development process

*This section is the mandatory “My AI Usage” documentation for the
assessment, written to describe honestly how AI tools were used.*

### How I approached the work

I did not give an AI one giant prompt and ask for the whole application.
That would have produced code I could not explain or debug. Instead, I
broke the project into small features, planned each one, and used AI at
specific stages. Two tools had different jobs:

- **ChatGPT** — understanding the assignment, breaking requirements into
  tasks, learning unfamiliar concepts in simple language, debugging
  guidance, preparing prompts and documentation. A learning companion,
  not just a code generator.
- **OpenCode** — working inside this repository: inspecting the existing
  code, writing tests first, implementing features in the existing
  layers, refactoring, and running verification (tests and builds).

My own judgment stayed in charge throughout: I decided the build order,
reviewed proposed contracts (status codes, messages, database policies),
approved each stage before the next began, tested manually (including
through Postman), and performed every Git commit myself.

### How I structured my prompts

Prompt quality mattered a lot. For OpenCode tasks I usually included:
what already exists (context), exactly what to build (objective),
expected behaviour and edge cases (requirements), which existing layers
to reuse (architecture), expected test coverage (testing), what must not
be touched — production database, existing tests, migrations
(safety/constraints) — which tests/builds to run (verification), a clear
completion report (reporting), and a hard stop: *do not commit; wait for
my approval*. Repeated instructions such as “inspect first”, “reuse the
existing architecture”, “do not weaken tests”, “test database only”, and
“suggest commits but never execute Git” appear in most of my prompts
because each one prevented a real class of mistakes.

### Test-driven development with the AI

Backend features followed RED → GREEN → REFACTOR, and I reviewed each
RED report — the failing tests — before approving implementation. The
tests pinned down behaviour first (for example: concurrent bookings must
not oversell; cancellation must restore seats exactly once; deleting an
event with bookings must return the exact 409 message). In GREEN, the
AI implemented the minimum that passed; in REFACTOR we cleaned up while
keeping the suite green. The full stored workflow lives in
`.opencode/skills/tdd-workflow/SKILL.md`.

### Agent Skills: what really exists vs what is planned

To be accurate:

- **Actually created and used:** the `tdd-workflow` skill
  (`.opencode/skills/tdd-workflow/SKILL.md`), plus a read-only
  `backend-reviewer` agent and a `suggest-commit` command template in
  `.opencode/`. These encode the repeated instructions above so sessions
  start consistently.
- **Designed/planned, not yet created as files:** a fuller backend-TDD
  skill, an API-development skill (routes/controllers/services/Joi/auth
  conventions), a frontend-development skill (components, API integration,
  states, build gate), and a code-review skill (security, duplication,
  coverage, database safety). I describe them here as plans, not as
  completed artifacts.

Reusable skills save repetition and make outputs more consistent,
especially the safety rules (test database only, no force-syncs, no
auto-commits) that must never be forgotten once.

### Challenges where AI helped me learn and fix

- **CORS:** the API worked in Postman but login failed in the browser.
  Understanding preflight rules led us to the real cause — the `cors`
  package was installed but never mounted — fixed with an allowlist,
  tests, and live verification.
- **Booking concurrency:** understanding *why* seats must be re-read
  after taking a row lock (not before) was the key insight; a dedicated
  concurrency test proved the behaviour.
- **Foreign keys:** why the test database user needed the `REFERENCES`
  privilege, and why `ON DELETE RESTRICT` protects booking history.
- **Session handling on the frontend:** restoring login state after a
  refresh by verifying the saved JWT with `/auth/me`, and handling `401`s
  without redirect loops.

### How I verified AI-generated work

I did not accept output because it looked right. For each stage I
reviewed the diff, ran the targeted tests, then the full backend suite
(**299 tests passing** at the final audit), ran the frontend production
build, checked that tests only ever touched `event_booking_test`
(and that production row counts were unchanged), probed security
behaviour deliberately (forged user ids, role injection at registration,
invalid tokens, other users’ bookings), and kept separate what was
automatically verified from what I checked manually in the browser and
Postman. A rule I kept throughout: never weaken a test to make it pass —
fix the implementation or consciously change the contract.

### My reflection

AI tools made this project faster and helped me learn as I built, in
areas I was still unfamiliar with. But they did not remove the need to
understand the system. I still had to decide what should happen, spot
the dangerous edge cases, review the changes, and take responsibility
for approving them. The most useful habit I developed was asking “why”
until I could explain the answer myself — about transactions, foreign
keys, tokens, CORS, and session state alike. A fuller write-up of this
process is available in
[`Tixora_AI_Usage_and_Development_Workflow.md`](Tixora_AI_Usage_and_Development_Workflow.md),
and the original OpenCode conversation export is preserved in
[`prompts/opencode/`](prompts/opencode/) in this repository, as the
assessment requires.

## 15. Future improvements

Not implemented yet — ideas for after this submission:

- Payment gateway integration (booking currently reserves seats with no
  payment step)
- Event image uploads (cards currently use category visuals)
- Pagination for very large event lists
- Email booking confirmations and reminders
- Password reset flow
- Automated frontend tests (component/E2E)
- Deployment to a cloud platform with managed MySQL


## 16. Contribution and license

Contributions are welcome in the spirit of this exercise: keep changes
small, follow the existing layered architecture, add or update tests with
behaviour changes, and run the backend suite and frontend build before
submitting.

There is currently **no `LICENSE` file** in this repository, so no license
is granted by default and all rights remain with the author. If you want
to reuse this code, add a license (for example MIT) or ask the author
first.
