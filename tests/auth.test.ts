import { beforeEach, describe, expect, it } from "vitest";
import { loginUser, registerUser } from "@/services/authService";
import { authenticate, signToken, verifyToken, assertAdmin } from "@/lib/auth";
import { freshDb } from "./helpers";
import type { Db } from "@/lib/db";

describe("auth service", () => {
  let db: Db;
  beforeEach(() => (db = freshDb()));

  it("registers a user with role 'user' and hashes the password", () => {
    const u = registerUser(db, { name: "Bob", email: "Bob@Example.com", password: "password123" });
    expect(u).toMatchObject({ name: "Bob", email: "bob@example.com", role: "user" });
    const row = db.prepare("SELECT password_hash FROM users WHERE id=?").get(u.id) as { password_hash: string };
    expect(row.password_hash).not.toBe("password123");
  });

  it("rejects duplicate emails with 409", () => {
    registerUser(db, { name: "Bob", email: "bob@example.com", password: "password123" });
    expect(() => registerUser(db, { name: "Bob2", email: "BOB@example.com", password: "password123" })).toThrow(
      expect.objectContaining({ status: 409 }),
    );
  });

  it.each([
    [{ name: "", email: "a@b.co", password: "password123" }],
    [{ name: "A", email: "not-an-email", password: "password123" }],
    [{ name: "A", email: "a@b.co", password: "short" }],
  ])("rejects invalid registration %j with 400", (input) => {
    expect(() => registerUser(db, input)).toThrow(expect.objectContaining({ status: 400 }));
  });

  it("logs in with correct credentials", () => {
    registerUser(db, { name: "Bob", email: "bob@example.com", password: "password123" });
    expect(loginUser(db, { email: "bob@example.com", password: "password123" }).email).toBe("bob@example.com");
  });

  it("rejects wrong password and unknown email with the same 401", () => {
    registerUser(db, { name: "Bob", email: "bob@example.com", password: "password123" });
    expect(() => loginUser(db, { email: "bob@example.com", password: "wrong-pass" })).toThrow(
      expect.objectContaining({ status: 401, message: "Invalid email or password" }),
    );
    expect(() => loginUser(db, { email: "nobody@example.com", password: "password123" })).toThrow(
      expect.objectContaining({ status: 401, message: "Invalid email or password" }),
    );
  });
});

describe("JWT helpers", () => {
  it("round-trips a token", () => {
    const t = signToken({ id: 7, role: "admin" });
    expect(verifyToken(t)).toEqual({ sub: 7, role: "admin" });
  });
  it("requires a Bearer header", () => {
    expect(() => authenticate(undefined)).toThrow(expect.objectContaining({ status: 401 }));
    expect(() => authenticate("Basic abc")).toThrow(expect.objectContaining({ status: 401 }));
    expect(() => authenticate("Bearer garbage")).toThrow(expect.objectContaining({ status: 401 }));
    expect(authenticate(`Bearer ${signToken({ id: 1, role: "user" })}`).sub).toBe(1);
  });
  it("blocks non-admins", () => {
    expect(() => assertAdmin({ sub: 1, role: "user" })).toThrow(expect.objectContaining({ status: 403 }));
    expect(() => assertAdmin({ sub: 1, role: "admin" })).not.toThrow();
  });
});
