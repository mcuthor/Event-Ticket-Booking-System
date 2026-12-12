/**
 * HTTP-level tests: call the real Next route handlers against a temp file database
 * to verify auth, admin-only access and response codes end to end.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dbFile = path.join(os.tmpdir(), `ticketly-test-${process.pid}.db`);
process.env.DATABASE_PATH = dbFile;

const call = async (handler: (...a: never[]) => Promise<Response>, url: string, o: { method?: string; token?: string; body?: unknown; id?: string } = {}) => {
  const res = await (handler as (r: Request, c: unknown) => Promise<Response>)(
    new Request(`http://localhost${url}`, {
      method: o.method ?? "GET",
      headers: { "content-type": "application/json", ...(o.token ? { authorization: `Bearer ${o.token}` } : {}) },
      body: o.body === undefined ? undefined : JSON.stringify(o.body),
    }),
    { params: Promise.resolve({ id: o.id ?? "" }) },
  );
  return { status: res.status, json: await res.json() };
};

describe("REST API", () => {
  let routes: Record<string, any>;
  let userToken: string;
  let adminToken: string;
  let eventId: number;
  let bookingId: number;

  beforeAll(async () => {
    const { getDb } = await import("@/lib/db");
    const { registerUser } = await import("@/services/authService");
    registerUser(getDb(), { name: "Admin", email: "admin@x.io", password: "password123" }, "admin");
    routes = {
      register: await import("@/app/api/auth/register/route"),
      login: await import("@/app/api/auth/login/route"),
      events: await import("@/app/api/events/route"),
      search: await import("@/app/api/events/search/route"),
      event: await import("@/app/api/events/[id]/route"),
      book: await import("@/app/api/events/[id]/book/route"),
      seats: await import("@/app/api/events/[id]/add-seats/route"),
      mine: await import("@/app/api/bookings/me/route"),
      cancel: await import("@/app/api/bookings/[id]/cancel/route"),
    };
  });
  afterAll(() => ["", "-wal", "-shm"].forEach((s) => fs.rmSync(dbFile + s, { force: true })));

  it("registers and logs in, returning a JWT", async () => {
    const r = await call(routes.register.POST, "/api/auth/register", { method: "POST", body: { name: "Ann", email: "ann@x.io", password: "password123" } });
    expect(r.status).toBe(201);
    userToken = r.json.token;
    const l = await call(routes.login.POST, "/api/auth/login", { method: "POST", body: { email: "admin@x.io", password: "password123" } });
    expect(l.status).toBe(200);
    adminToken = l.json.token;
    expect((await call(routes.login.POST, "/api/auth/login", { method: "POST", body: { email: "admin@x.io", password: "bad" } })).status).toBe(401);
  });

  it("protects event endpoints", async () => {
    expect((await call(routes.events.GET, "/api/events")).status).toBe(401);
    expect((await call(routes.events.POST, "/api/events", { method: "POST", token: userToken, body: {} })).status).toBe(403);
  });

  it("lets an admin create events and rejects duplicate codes", async () => {
    const body = { code: "E1", name: "Show", venue: "Hall", category: "theatre", dateTime: "2999-01-01T10:00:00Z", price: 10, seatsAvailable: 5 };
    const c = await call(routes.events.POST, "/api/events", { method: "POST", token: adminToken, body });
    expect(c.status).toBe(201);
    eventId = c.json.id;
    const dup = await call(routes.events.POST, "/api/events", { method: "POST", token: adminToken, body });
    expect(dup.status).toBe(409);
    expect(dup.json.error).toMatch(/already in use/);
  });

  it("lists and searches events", async () => {
    expect((await call(routes.events.GET, "/api/events", { token: userToken })).json).toHaveLength(1);
    expect((await call(routes.search.GET, "/api/events/search?category=theatre&maxPrice=20", { token: userToken })).json).toHaveLength(1);
    expect((await call(routes.search.GET, "/api/events/search?category=sports", { token: userToken })).json).toHaveLength(0);
  });

  it("books, validates, lists and cancels", async () => {
    const id = String(eventId);
    expect((await call(routes.book.POST, "/x", { method: "POST", token: userToken, id, body: { tickets: 0 } })).status).toBe(400);
    expect((await call(routes.book.POST, "/x", { method: "POST", token: userToken, id, body: { tickets: 9 } })).status).toBe(400);
    const b = await call(routes.book.POST, "/x", { method: "POST", token: userToken, id, body: { tickets: 2 } });
    expect(b.status).toBe(201);
    expect(b.json.totalPrice).toBe(20);
    bookingId = b.json.id;
    expect((await call(routes.mine.GET, "/api/bookings/me", { token: userToken })).json).toHaveLength(1);
    expect((await call(routes.cancel.POST, "/x", { method: "POST", token: adminToken, id: String(bookingId) })).status).toBe(403);
    expect((await call(routes.cancel.POST, "/x", { method: "POST", token: userToken, id: String(bookingId) })).json.status).toBe("cancelled");
    expect((await call(routes.cancel.POST, "/x", { method: "POST", token: userToken, id: String(bookingId) })).status).toBe(409);
  });

  it("admin can add seats, update and delete", async () => {
    const id = String(eventId);
    expect((await call(routes.seats.POST, "/x", { method: "POST", token: adminToken, id, body: { seats: 50 } })).json.seatsAvailable).toBe(55);
    expect((await call(routes.event.PUT, "/x", { method: "PUT", token: adminToken, id, body: { name: "Show 2" } })).json.name).toBe("Show 2");
    expect((await call(routes.event.DELETE, "/x", { method: "DELETE", token: adminToken, id })).status).toBe(200);
    expect((await call(routes.event.DELETE, "/x", { method: "DELETE", token: adminToken, id })).status).toBe(404);
  });

  it("rejects malformed JSON bodies", async () => {
    const res = await routes.register.POST(new Request("http://localhost/x", { method: "POST", body: "{nope" }), { params: Promise.resolve({}) });
    expect(res.status).toBe(400);
  });
});
