import { beforeEach, describe, expect, it } from "vitest";
import { bookTickets, cancelBooking, listUserBookings } from "@/services/bookingService";
import { getEvent, updateEvent } from "@/services/eventService";
import { NOW, PAST, freshDb, makeEvent, makeUser } from "./helpers";
import type { Db } from "@/lib/db";

const seats = (db: Db, id: number) => getEvent(db, id).seatsAvailable;
const status = (s: number) => expect.objectContaining({ status: s });

describe("booking service", () => {
  let db: Db;
  let userId: number;
  let eventId: number;

  beforeEach(() => {
    db = freshDb();
    userId = makeUser(db).id;
    eventId = makeEvent(db, { price: 25.5, seatsAvailable: 10 }).id;
  });

  describe("book", () => {
    it("creates a confirmed booking, stores total price and reduces seats", () => {
      const b = bookTickets(db, userId, eventId, 3, NOW);
      expect(b).toMatchObject({
        userId, eventId, tickets: 3, pricePerTicket: 25.5, totalPrice: 76.5,
        status: "confirmed", bookedAt: NOW.toISOString(), canCancel: true,
      });
      expect(seats(db, eventId)).toBe(7);
    });

    it("can book exactly all remaining seats (sold out afterwards)", () => {
      bookTickets(db, userId, eventId, 10, NOW);
      expect(seats(db, eventId)).toBe(0);
      expect(() => bookTickets(db, userId, eventId, 1, NOW)).toThrow(status(400));
    });

    it("keeps the booking-time price after the event price changes", () => {
      const b = bookTickets(db, userId, eventId, 2, NOW);
      updateEvent(db, eventId, { price: 100 });
      expect(listUserBookings(db, userId, NOW)[0]).toMatchObject({ id: b.id, totalPrice: 51 });
    });

    it.each([0, -1, 1.5, "2", null, undefined, NaN])("rejects ticket count %s and leaves seats unchanged", (bad) => {
      expect(() => bookTickets(db, userId, eventId, bad, NOW)).toThrow(status(400));
      expect(seats(db, eventId)).toBe(10);
    });

    it("rejects more tickets than seats available and leaves seats unchanged", () => {
      expect(() => bookTickets(db, userId, eventId, 11, NOW)).toThrow(
        expect.objectContaining({ status: 400, message: expect.stringContaining("10") }),
      );
      expect(seats(db, eventId)).toBe(10);
    });

    it("rejects booking an event that has already started", () => {
      const past = makeEvent(db, { code: "OLD", dateTime: PAST }).id;
      expect(() => bookTickets(db, userId, past, 1, NOW)).toThrow(status(400));
      expect(seats(db, past)).toBe(10);
    });

    it("404s for unknown event", () => {
      expect(() => bookTickets(db, userId, 999, 1, NOW)).toThrow(status(404));
    });
  });

  describe("list my bookings", () => {
    it("returns only the user's bookings, newest first, with event info", () => {
      const other = makeUser(db, "bob@example.com").id;
      bookTickets(db, userId, eventId, 1, new Date("2030-06-01T10:00:00Z"));
      bookTickets(db, userId, eventId, 2, new Date("2030-06-01T11:00:00Z"));
      bookTickets(db, other, eventId, 1, NOW);
      const list = listUserBookings(db, userId, NOW);
      expect(list.map((b) => b.tickets)).toEqual([2, 1]);
      expect(list[0].event).toMatchObject({ name: "Rock Night", code: "EVT-1" });
    });
  });

  describe("cancel", () => {
    it("marks the booking cancelled and returns tickets to the event", () => {
      const b = bookTickets(db, userId, eventId, 4, NOW);
      const c = cancelBooking(db, userId, b.id, NOW);
      expect(c).toMatchObject({ status: "cancelled", canCancel: false });
      expect(seats(db, eventId)).toBe(10);
    });

    it("cannot cancel twice (and does not double-return seats)", () => {
      const b = bookTickets(db, userId, eventId, 4, NOW);
      cancelBooking(db, userId, b.id, NOW);
      expect(() => cancelBooking(db, userId, b.id, NOW)).toThrow(status(409));
      expect(seats(db, eventId)).toBe(10);
    });

    it("only the booking owner can cancel", () => {
      const other = makeUser(db, "bob@example.com").id;
      const b = bookTickets(db, userId, eventId, 2, NOW);
      expect(() => cancelBooking(db, other, b.id, NOW)).toThrow(status(403));
      expect(seats(db, eventId)).toBe(8);
    });

    it("cannot cancel once the event has started", () => {
      const b = bookTickets(db, userId, eventId, 2, NOW);
      const afterStart = new Date("2030-07-01T18:00:00.000Z");
      expect(() => cancelBooking(db, userId, b.id, afterStart)).toThrow(status(400));
      expect(listUserBookings(db, userId, afterStart)[0].canCancel).toBe(false);
      expect(seats(db, eventId)).toBe(8);
    });

    it("404s for unknown booking", () => {
      expect(() => cancelBooking(db, userId, 999, NOW)).toThrow(status(404));
    });
  });
});
