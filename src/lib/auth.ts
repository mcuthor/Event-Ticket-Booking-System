import jwt from "jsonwebtoken";
import { forbidden, unauthorized } from "./errors";
import type { Role, User } from "./types";

const EXPIRY = "7d";

function secret(): string {
  const s = process.env.JWT_SECRET;
  if (!s) {
    if (process.env.NODE_ENV === "production") throw new Error("JWT_SECRET must be set in production");
    return "dev-only-secret";
  }
  return s;
}

export interface TokenPayload {
  sub: number;
  role: Role;
}

export function signToken(user: Pick<User, "id" | "role">): string {
  return jwt.sign({ sub: user.id, role: user.role }, secret(), { expiresIn: EXPIRY });
}

export function verifyToken(token: string): TokenPayload {
  try {
    const p = jwt.verify(token, secret()) as unknown as TokenPayload;
    return { sub: Number(p.sub), role: p.role };
  } catch {
    throw unauthorized("Invalid or expired token");
  }
}

/** Extracts and verifies a Bearer token from an Authorization header value. */
export function authenticate(header: string | null | undefined): TokenPayload {
  if (!header || !header.startsWith("Bearer ")) throw unauthorized();
  return verifyToken(header.slice(7).trim());
}

export function assertAdmin(p: TokenPayload): void {
  if (p.role !== "admin") throw forbidden("Admin access required");
}
