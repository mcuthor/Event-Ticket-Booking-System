import bcrypt from "bcryptjs";
import type { Db } from "@/lib/db";
import { conflict, unauthorized, badRequest } from "@/lib/errors";
import type { Role, User } from "@/lib/types";
import { requireEmail, requireString } from "@/lib/validation";

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
}

const toUser = (r: UserRow): User => ({ id: r.id, name: r.name, email: r.email, role: r.role });

export interface RegisterInput {
  name: unknown;
  email: unknown;
  password: unknown;
}

/** Registers a regular user. Admins are created only via the seed script. */
export function registerUser(db: Db, input: RegisterInput, role: Role = "user"): User {
  const name = requireString(input.name, "name", 100);
  const email = requireEmail(input.email);
  if (typeof input.password !== "string" || input.password.length < 8)
    throw badRequest("password must be at least 8 characters");

  if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(email)) throw conflict("Email is already registered");

  const hash = bcrypt.hashSync(input.password, 10);
  const info = db
    .prepare("INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?,?,?,?,?)")
    .run(name, email, hash, role, new Date().toISOString());
  return { id: Number(info.lastInsertRowid), name, email, role };
}

export function loginUser(db: Db, input: { email: unknown; password: unknown }): User {
  const invalid = unauthorized("Invalid email or password");
  if (typeof input.email !== "string" || typeof input.password !== "string") throw invalid;
  const row = db.prepare("SELECT * FROM users WHERE email = ?").get(input.email.trim().toLowerCase()) as
    | UserRow
    | undefined;
  // Same error for unknown email and wrong password: do not leak which accounts exist.
  if (!row || !bcrypt.compareSync(input.password, row.password_hash)) throw invalid;
  return toUser(row);
}

export function getUserById(db: Db, id: number): User | undefined {
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
  return row && toUser(row);
}
