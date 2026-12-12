import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

export type Db = Database.Database;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  created_at    TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS events (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  code            TEXT NOT NULL UNIQUE,
  name            TEXT NOT NULL,
  venue           TEXT NOT NULL,
  category        TEXT NOT NULL,
  starts_at       TEXT NOT NULL,
  price           REAL NOT NULL CHECK (price >= 0),
  seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
  created_at      TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS bookings (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id           INTEGER NOT NULL REFERENCES users(id),
  event_id          INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  tickets           INTEGER NOT NULL CHECK (tickets >= 1),
  price_per_ticket  REAL NOT NULL,
  total_price       REAL NOT NULL,
  booked_at         TEXT NOT NULL,
  status            TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled'))
);
CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events(starts_at);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
`;

/** Opens (and migrates) a SQLite database file. Pass ":memory:" only for throw-away use. */
export function openDatabase(file: string): Db {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA);
  return db;
}

// Reuse one connection across hot reloads in dev.
const g = globalThis as unknown as { __ticketlyDb?: Db };

/** Shared application database (file-backed, see DATABASE_PATH). */
export function getDb(): Db {
  if (!g.__ticketlyDb) g.__ticketlyDb = openDatabase(process.env.DATABASE_PATH ?? "./data/ticketly.db");
  return g.__ticketlyDb;
}
