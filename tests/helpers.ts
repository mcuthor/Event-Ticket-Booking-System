import { openDatabase, type Db } from "@/lib/db";
import { registerUser } from "@/services/authService";
import { createEvent, type EventInput } from "@/services/eventService";

export const NOW = new Date("2030-06-01T10:00:00.000Z");
export const FUTURE = "2030-07-01T18:00:00.000Z";
export const PAST = "2030-05-01T18:00:00.000Z";

/** Fresh, isolated SQLite database per test (temp in-memory instance of the real schema). */
export function freshDb(): Db {
  return openDatabase(":memory:");
}

export function makeUser(db: Db, email = "alice@example.com") {
  return registerUser(db, { name: "Alice", email, password: "password123" });
}

export function makeEvent(db: Db, over: Partial<EventInput> = {}) {
  return createEvent(db, {
    code: "EVT-1",
    name: "Rock Night",
    venue: "Grand Arena",
    category: "concert",
    dateTime: FUTURE,
    price: 50,
    seatsAvailable: 10,
    ...over,
  });
}
