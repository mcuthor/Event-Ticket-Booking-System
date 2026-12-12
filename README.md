# 🎟️ Ticketly - Event Ticket Booking System

A full-stack event ticket booking app built for the Incubyte TDD kata.
**Next.js 15 (App Router) · TypeScript · React 19 · Tailwind CSS · SQLite (better-sqlite3) · JWT · Vitest**

Users register / log in, browse and search upcoming events, book a chosen number of tickets and cancel
bookings before the event starts. Admins add, edit, delete events and add seats.

## Architecture

```
src/
  app/api/**        Thin REST route handlers (HTTP only: auth, parse, respond)
  services/         Business rules (auth, events, bookings) - pure functions over a DB handle
  lib/              db (schema), auth (JWT), validation, errors, http wrapper
  app/**, components/  React SPA UI (Tailwind)
tests/              Vitest: service unit tests + HTTP-level API tests
scripts/seed.ts     Creates an admin user and sample events
```

Design notes (SOLID): routes only translate HTTP; all rules live in services that take the DB and the
current time as arguments (dependency injection → deterministic tests). Booking and cancellation run in
SQLite **transactions**, so seats can't be oversold or double-returned.

## Setup

Requirements: Node.js 20+ (tested on 22).

```bash
npm install
cp .env.example .env.local      # set JWT_SECRET
npm run seed                    # admin account + sample events
npm run dev                     # http://localhost:3000
```

Admin login (from `.env.example`): `admin@ticketly.dev` / `Admin@12345`. Public sign-up always creates
regular users; admins are only created by the seed script.
The database is a persistent SQLite file at `DATABASE_PATH` (default `./data/ticketly.db`).

Production: `npm run build && npm start` (set a strong `JWT_SECRET`).

## Tests

```bash
npm test               # run all tests
npm run test:coverage  # with coverage
```

See [TEST_REPORT.txt](./TEST_REPORT.txt) for the latest run (68 tests passing).

## API

All routes except auth need `Authorization: Bearer <token>`. Errors: `{ "error": "message" }`.

| Method & path | Access | Notes |
|---|---|---|
| POST `/api/auth/register` | public | `{name,email,password}` → `{user,token}` |
| POST `/api/auth/login` | public | `{email,password}` → `{user,token}` |
| GET `/api/events` | user | upcoming events |
| GET `/api/events/search` | user | `name, venue, category, from, to, minPrice, maxPrice, q` |
| POST `/api/events` | admin | `{code,name,venue,category,dateTime,price,seatsAvailable}` |
| PUT `/api/events/:id` | admin | partial update |
| DELETE `/api/events/:id` | admin | also deletes its bookings |
| POST `/api/events/:id/book` | user | `{ "tickets": 2 }` |
| POST `/api/events/:id/add-seats` | admin | `{ "seats": 50 }` |
| GET `/api/bookings/me` | user | own bookings |
| POST `/api/bookings/:id/cancel` | owner | before event start, once only |

Business rules implemented: unique event code (case-insensitive, 409), ticket count whole number ≥ 1 and
≤ seats available (400, seats unchanged), no booking of started events, booking stores user/event/tickets/
total price (price at booking time × tickets)/timestamp/status, cancellation only by owner, before start,
not twice, and returns seats.

## Screenshots

_Add screenshots of: login, events dashboard with filters, booking modal, My Bookings, admin page._
(Place images in `docs/screenshots/` and link them here.)

## My AI Usage

> **Fill this in honestly before submitting.** Template:

- **Tools used:** Claude (Anthropic) - used to generate the initial codebase for this project.
- **How I used them:** _e.g. generated the scaffold, services, tests, API routes and React UI; I reviewed,
  ran and modified …_
- **Reflection:** _what AI sped up, what you had to correct, what you learned._

Chat history is in [`prompts/`](./prompts).

## Deployment (optional)

Because it uses a local SQLite file, deploy on a host with a persistent disk (Render, Railway, Fly.io, a VPS)
rather than serverless platforms like Vercel.
