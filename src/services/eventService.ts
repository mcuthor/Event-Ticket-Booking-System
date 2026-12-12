import type { Db } from "@/lib/db";
import { badRequest, conflict, notFound } from "@/lib/errors";
import type { EventDto } from "@/lib/types";
import { requireDate, requirePrice, requireString, requireWholeNumber } from "@/lib/validation";

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  starts_at: string;
  price: number;
  seats_available: number;
}

const toDto = (r: EventRow): EventDto => ({
  id: r.id,
  code: r.code,
  name: r.name,
  venue: r.venue,
  category: r.category,
  dateTime: r.starts_at,
  price: r.price,
  seatsAvailable: r.seats_available,
});

export interface EventInput {
  code: unknown;
  name: unknown;
  venue: unknown;
  category: unknown;
  dateTime: unknown;
  price: unknown;
  seatsAvailable: unknown;
}

export interface SearchFilters {
  q?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  from?: unknown;
  to?: unknown;
  minPrice?: unknown;
  maxPrice?: unknown;
}

/** Event codes are unique, case-insensitively. Stored upper-cased. */
const normaliseCode = (v: unknown) => requireString(v, "code", 50).toUpperCase();

function assertCodeFree(db: Db, code: string, exceptId?: number) {
  const hit = db.prepare("SELECT id FROM events WHERE code = ?").get(code) as { id: number } | undefined;
  if (hit && hit.id !== exceptId) throw conflict(`Event code "${code}" is already in use`);
}

export function getEvent(db: Db, id: number): EventDto {
  const row = db.prepare("SELECT * FROM events WHERE id = ?").get(id) as EventRow | undefined;
  if (!row) throw notFound("Event not found");
  return toDto(row);
}

export function createEvent(db: Db, input: EventInput): EventDto {
  const code = normaliseCode(input.code);
  const data = {
    name: requireString(input.name, "name"),
    venue: requireString(input.venue, "venue"),
    category: requireString(input.category, "category", 50).toLowerCase(),
    startsAt: requireDate(input.dateTime),
    price: requirePrice(input.price),
    seats: requireWholeNumber(input.seatsAvailable, "seatsAvailable", 0),
  };
  assertCodeFree(db, code);
  const info = db
    .prepare(
      `INSERT INTO events (code, name, venue, category, starts_at, price, seats_available, created_at)
       VALUES (?,?,?,?,?,?,?,?)`,
    )
    .run(code, data.name, data.venue, data.category, data.startsAt, data.price, data.seats, new Date().toISOString());
  return getEvent(db, Number(info.lastInsertRowid));
}

/** Partial update: only provided fields are validated and changed. */
export function updateEvent(db: Db, id: number, patch: Partial<EventInput>): EventDto {
  const current = getEvent(db, id);
  const code = patch.code !== undefined ? normaliseCode(patch.code) : current.code;
  assertCodeFree(db, code, id);
  const next = {
    name: patch.name !== undefined ? requireString(patch.name, "name") : current.name,
    venue: patch.venue !== undefined ? requireString(patch.venue, "venue") : current.venue,
    category: patch.category !== undefined ? requireString(patch.category, "category", 50).toLowerCase() : current.category,
    startsAt: patch.dateTime !== undefined ? requireDate(patch.dateTime) : current.dateTime,
    price: patch.price !== undefined ? requirePrice(patch.price) : current.price,
    seats: patch.seatsAvailable !== undefined ? requireWholeNumber(patch.seatsAvailable, "seatsAvailable", 0) : current.seatsAvailable,
  };
  db.prepare(
    `UPDATE events SET code=?, name=?, venue=?, category=?, starts_at=?, price=?, seats_available=? WHERE id=?`,
  ).run(code, next.name, next.venue, next.category, next.startsAt, next.price, next.seats, id);
  return getEvent(db, id);
}

/** Deletes an event; its bookings are removed with it (ON DELETE CASCADE). */
export function deleteEvent(db: Db, id: number): void {
  if (db.prepare("DELETE FROM events WHERE id = ?").run(id).changes === 0) throw notFound("Event not found");
}

export function addSeats(db: Db, id: number, seats: unknown): EventDto {
  const n = requireWholeNumber(seats, "seats", 1);
  const info = db.prepare("UPDATE events SET seats_available = seats_available + ? WHERE id = ?").run(n, id);
  if (info.changes === 0) throw notFound("Event not found");
  return getEvent(db, id);
}

export function listUpcomingEvents(db: Db, now = new Date(), opts: { includePast?: boolean } = {}): EventDto[] {
  const rows = opts.includePast
    ? db.prepare("SELECT * FROM events ORDER BY starts_at ASC").all()
    : db.prepare("SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at ASC").all(now.toISOString());
  return (rows as EventRow[]).map(toDto);
}

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);
const optionalText = (v: unknown, f: string) => (v === undefined || v === "" ? undefined : requireString(v, f));

function optionalNumber(v: unknown, f: string): number | undefined {
  if (v === undefined || v === "") return undefined;
  const n = typeof v === "string" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isFinite(n)) throw badRequest(`${f} must be a number`);
  return n;
}

function optionalDate(v: unknown, f: string): string | undefined {
  return v === undefined || v === "" ? undefined : requireDate(v, f);
}

/** Searches upcoming events. All filters are optional and AND-ed together. */
export function searchEvents(db: Db, f: SearchFilters, now = new Date()): EventDto[] {
  const where: string[] = ["starts_at > ?"];
  const args: (string | number)[] = [now.toISOString()];
  const like = (col: string, text: string) => {
    where.push(`${col} LIKE ? ESCAPE '\\' COLLATE NOCASE`);
    args.push(`%${escapeLike(text)}%`);
  };

  const q = optionalText(f.q, "q");
  if (q) {
    where.push(`(name LIKE ? ESCAPE '\\' COLLATE NOCASE OR venue LIKE ? ESCAPE '\\' COLLATE NOCASE OR code LIKE ? ESCAPE '\\' COLLATE NOCASE)`);
    args.push(...Array(3).fill(`%${escapeLike(q)}%`));
  }
  const name = optionalText(f.name, "name");
  if (name) like("name", name);
  const venue = optionalText(f.venue, "venue");
  if (venue) like("venue", venue);
  const category = optionalText(f.category, "category");
  if (category) {
    where.push("category = ? COLLATE NOCASE");
    args.push(category);
  }
  const from = optionalDate(f.from, "from");
  if (from) {
    where.push("starts_at >= ?");
    args.push(from);
  }
  const to = optionalDate(f.to, "to");
  if (to) {
    where.push("starts_at <= ?");
    args.push(to);
  }
  const min = optionalNumber(f.minPrice, "minPrice");
  if (min !== undefined) {
    where.push("price >= ?");
    args.push(min);
  }
  const max = optionalNumber(f.maxPrice, "maxPrice");
  if (max !== undefined) {
    where.push("price <= ?");
    args.push(max);
  }

  const rows = db.prepare(`SELECT * FROM events WHERE ${where.join(" AND ")} ORDER BY starts_at ASC`).all(...args);
  return (rows as EventRow[]).map(toDto);
}
