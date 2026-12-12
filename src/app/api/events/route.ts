import { route } from "@/lib/http";
import { createEvent, listUpcomingEvents } from "@/services/eventService";

/** GET /api/events - upcoming events (?includePast=true is honoured for admins only). */
export const GET = route("user", async ({ db, req, auth }) => {
  const includePast = new URL(req.url).searchParams.get("includePast") === "true" && auth.role === "admin";
  return { data: listUpcomingEvents(db, new Date(), { includePast }) };
});

/** POST /api/events - admin only. */
export const POST = route("admin", async ({ db, body }) => ({ status: 201, data: createEvent(db, await body()) }));
