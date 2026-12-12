import { beforeEach, describe, expect, it } from "vitest";
import {
  addSeats, createEvent, deleteEvent, listUpcomingEvents, searchEvents, updateEvent,
} from "@/services/eventService";
import { FUTURE, NOW, PAST, freshDb, makeEvent } from "./helpers";
import type { Db } from "@/lib/db";

describe("event service", () => {
  let db: Db;
  beforeEach(() => (db = freshDb()));

  describe("create", () => {
    it("creates an event with all required fields", () => {
      const e = makeEvent(db);
      expect(e).toMatchObject({
        id: expect.any(Number), code: "EVT-1", name: "Rock Night", venue: "Grand Arena",
        category: "concert", dateTime: FUTURE, price: 50, seatsAvailable: 10,
      });
    });

    it("rejects a duplicate event code with a clear 409 error", () => {
      makeEvent(db);
      expect(() => makeEvent(db, { name: "Other" })).toThrow(
        expect.objectContaining({ status: 409, message: expect.stringContaining("EVT-1") }),
      );
    });

    it("treats event codes case-insensitively", () => {
      makeEvent(db, { code: "abc" });
      expect(() => makeEvent(db, { code: "ABC" })).toThrow(expect.objectContaining({ status: 409 }));
    });

    it.each([
      ["missing name", { name: "" }],
      ["bad date", { dateTime: "yesterday-ish" }],
      ["negative price", { price: -1 }],
      ["fractional seats", { seatsAvailable: 2.5 }],
      ["negative seats", { seatsAvailable: -1 }],
    ])("rejects %s", (_l, over) => {
      expect(() => makeEvent(db, over as never)).toThrow(expect.objectContaining({ status: 400 }));
    });
  });

  describe("list upcoming", () => {
    it("returns only future events ordered by date", () => {
      makeEvent(db, { code: "B", dateTime: "2030-09-01T10:00:00Z" });
      makeEvent(db, { code: "A", dateTime: "2030-07-01T10:00:00Z" });
      makeEvent(db, { code: "OLD", dateTime: PAST });
      expect(listUpcomingEvents(db, NOW).map((e) => e.code)).toEqual(["A", "B"]);
    });
    it("can include past events for admins", () => {
      makeEvent(db, { code: "OLD", dateTime: PAST });
      expect(listUpcomingEvents(db, NOW, { includePast: true })).toHaveLength(1);
    });
  });

  describe("search", () => {
    beforeEach(() => {
      makeEvent(db, { code: "C1", name: "Rock Night", venue: "Grand Arena", category: "concert", price: 50, dateTime: "2030-07-01T10:00:00Z" });
      makeEvent(db, { code: "C2", name: "Jazz Evening", venue: "Blue Room", category: "concert", price: 20, dateTime: "2030-08-01T10:00:00Z" });
      makeEvent(db, { code: "S1", name: "Cup Final", venue: "Grand Stadium", category: "sports", price: 120, dateTime: "2030-09-01T10:00:00Z" });
    });
    const codes = (f: object) => searchEvents(db, f, NOW).map((e) => e.code);

    it("filters by name (partial, case-insensitive)", () => expect(codes({ name: "jazz" })).toEqual(["C2"]));
    it("filters by venue", () => expect(codes({ venue: "grand" })).toEqual(["C1", "S1"]));
    it("filters by category", () => expect(codes({ category: "SPORTS" })).toEqual(["S1"]));
    it("filters by date range", () =>
      expect(codes({ from: "2030-07-15T00:00:00Z", to: "2030-08-15T00:00:00Z" })).toEqual(["C2"]));
    it("filters by price range", () => expect(codes({ minPrice: 30, maxPrice: 100 })).toEqual(["C1"]));
    it("combines filters", () => expect(codes({ category: "concert", maxPrice: 25 })).toEqual(["C2"]));
    it("free-text q matches name, venue or code", () => {
      expect(codes({ q: "blue" })).toEqual(["C2"]);
      expect(codes({ q: "s1" })).toEqual(["S1"]);
    });
    it("treats LIKE wildcards literally", () => expect(codes({ name: "%" })).toEqual([]));
    it("rejects invalid filters", () => {
      expect(() => searchEvents(db, { minPrice: "abc" }, NOW)).toThrow(expect.objectContaining({ status: 400 }));
      expect(() => searchEvents(db, { from: "nope" }, NOW)).toThrow(expect.objectContaining({ status: 400 }));
    });
  });

  describe("update", () => {
    it("updates provided fields only", () => {
      const e = makeEvent(db);
      const u = updateEvent(db, e.id, { name: "Rock Night 2", price: 65 });
      expect(u).toMatchObject({ name: "Rock Night 2", price: 65, venue: "Grand Arena", code: "EVT-1" });
    });
    it("rejects changing the code to one used by another event", () => {
      makeEvent(db, { code: "A" });
      const b = makeEvent(db, { code: "B" });
      expect(() => updateEvent(db, b.id, { code: "A" })).toThrow(expect.objectContaining({ status: 409 }));
    });
    it("allows keeping its own code", () => {
      const e = makeEvent(db);
      expect(updateEvent(db, e.id, { code: "EVT-1", name: "X" }).name).toBe("X");
    });
    it("404s for unknown events", () => {
      expect(() => updateEvent(db, 999, { name: "x" })).toThrow(expect.objectContaining({ status: 404 }));
    });
  });

  describe("delete", () => {
    it("removes the event", () => {
      const e = makeEvent(db);
      deleteEvent(db, e.id);
      expect(listUpcomingEvents(db, NOW)).toHaveLength(0);
    });
    it("404s for unknown events", () => {
      expect(() => deleteEvent(db, 5)).toThrow(expect.objectContaining({ status: 404 }));
    });
  });

  describe("add seats", () => {
    it("increases seats available", () => {
      const e = makeEvent(db, { seatsAvailable: 5 });
      expect(addSeats(db, e.id, 50).seatsAvailable).toBe(55);
    });
    it.each([0, -3, 1.5, "10", null])("rejects invalid seat count %s", (bad) => {
      const e = makeEvent(db);
      expect(() => addSeats(db, e.id, bad)).toThrow(expect.objectContaining({ status: 400 }));
    });
    it("404s for unknown events", () => {
      expect(() => addSeats(db, 42, 5)).toThrow(expect.objectContaining({ status: 404 }));
    });
  });
});
