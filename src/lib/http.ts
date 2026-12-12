import { NextResponse } from "next/server";
import { assertAdmin, authenticate, type TokenPayload } from "./auth";
import { AppError, badRequest } from "./errors";
import { getDb, type Db } from "./db";

type Access = "public" | "user" | "admin";

interface Ctx {
  db: Db;
  req: Request;
  auth: TokenPayload;
  params: Record<string, string>;
  /** Parsed JSON body; fields are `any` because services validate every value. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: () => Promise<any>;
}

/**
 * Wraps a route handler: authenticates, authorises, parses JSON safely and
 * converts AppError into a consistent `{ error }` JSON response.
 */
export function route(access: Access, handler: (ctx: Ctx) => Promise<{ status?: number; data: unknown }>) {
  return async (req: Request, routeCtx: { params: Promise<Record<string, string>> }) => {
    try {
      const auth = access === "public" ? ({} as TokenPayload) : authenticate(req.headers.get("authorization"));
      if (access === "admin") assertAdmin(auth);
      const params = (await routeCtx?.params) ?? {};
      const body = async () => {
        try {
          const parsed = await req.json();
          if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
          return parsed;
        } catch {
          throw badRequest("Request body must be a valid JSON object");
        }
      };
      const out = await handler({ db: getDb(), req, auth, params, body });
      return NextResponse.json(out.data, { status: out.status ?? 200 });
    } catch (err) {
      if (err instanceof AppError) return NextResponse.json({ error: err.message }, { status: err.status });
      console.error(err);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  };
}

/** Parses a path id such as "12"; throws 400 when it is not a positive integer. */
export function idParam(raw: string | undefined): number {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) throw badRequest("Invalid id");
  return n;
}
