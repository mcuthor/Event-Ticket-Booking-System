import type { Db } from "@/lib/db";
import { badRequest, conflict, forbidden, notFound } from "@/lib/errors";
import type { BookingDto, BookingStatus } from "@/lib/types";
import { requireWholeNumber } from "@/lib/validation";

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  price_per_ticket: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
  event_name: string;
  event_code: string;
  event_venue: string;
  event_starts_at: string;
}

const SELECT = `
  SELECT b.*, e.name AS event_name, e.code AS event_code, e.venue AS event_venue, e.starts_at AS event_starts_at
  FROM bookings b JOIN events e ON e.id = b.event_id`;

/** A booking can be cancelled only while confirmed and before the event starts. */
const isCancellable = (status: BookingStatus, startsAt: string, now: Date) =>
  status === "confirmed" && new Date(startsAt).getTime() > now.getTime();

const toDto = (r: BookingRow, now: Date): BookingDto => ({
  id: r.id,
  userId: r.user_id,
  eventId: r.event_id,
  tickets: r.tickets,
  pricePerTicket: r.price_per_ticket,
  totalPrice: r.total_price,
  bookedAt: r.booked_at,
  status: r.status,
  event: { name: r.event_name, code: r.event_code, venue: r.event_venue, dateTime: r.event_starts_at },
  canCancel: isCancellable(r.status, r.event_starts_at, now),
});

const getRow = (db: Db, id: number) => db.prepare(`${SELECT} WHERE b.id = ?`).get(id) as BookingRow | undefined;

/**
 * Books tickets atomically: validation, seat decrement and booking insert happen
 * in one transaction so seats can never go negative or be double-sold.
 */
export function bookTickets(db: Db, userId: number, eventId: number, tickets: unknown, now = new Date()): BookingDto {
  const count = requireWholeNumber(tickets, "tickets", 1);

  const run = db.transaction(() => {
    const ev = db.prepare("SELECT * FROM events WHERE id = ?").get(eventId) as
      | { price: number; seats_available: number; starts_at: string }
      | undefined;
    if (!ev) throw notFound("Event not found");
    if (new Date(ev.starts_at).getTime() <= now.getTime()) throw badRequest("This event has already started");
    if (count > ev.seats_available)
      throw badRequest(
        ev.seats_available === 0 ? "This event is sold out" : `Only ${ev.seats_available} seat(s) available`,
      );

    db.prepare("UPDATE events SET seats_available = seats_available - ? WHERE id = ?").run(count, eventId);
    const total = Math.round(ev.price * count * 100) / 100;
    const info = db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, price_per_ticket, total_price, booked_at, status)
         VALUES (?,?,?,?,?,?, 'confirmed')`,
      )
      .run(userId, eventId, count, ev.price, total, now.toISOString());
    return Number(info.lastInsertRowid);
  });

  return toDto(getRow(db, run())!, now);
}

export function listUserBookings(db: Db, userId: number, now = new Date()): BookingDto[] {
  const rows = db
    .prepare(`${SELECT} WHERE b.user_id = ? ORDER BY b.booked_at DESC, b.id DESC`)
    .all(userId) as BookingRow[];
  return rows.map((r) => toDto(r, now));
}

/** Cancels a booking owned by `userId`, returning its tickets to the event. */
export function cancelBooking(db: Db, userId: number, bookingId: number, now = new Date()): BookingDto {
  db.transaction(() => {
    const row = getRow(db, bookingId);
    if (!row) throw notFound("Booking not found");
    if (row.user_id !== userId) throw forbidden("You can only cancel your own bookings");
    if (row.status === "cancelled") throw conflict("Booking is already cancelled");
    if (new Date(row.event_starts_at).getTime() <= now.getTime())
      throw badRequest("Bookings cannot be cancelled after the event has started");

    db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(bookingId);
    db.prepare("UPDATE events SET seats_available = seats_available + ? WHERE id = ?").run(row.tickets, row.event_id);
  })();
  return toDto(getRow(db, bookingId)!, now);
}
