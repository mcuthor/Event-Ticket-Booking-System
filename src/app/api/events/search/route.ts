import { route } from "@/lib/http";
import { searchEvents } from "@/services/eventService";

/** GET /api/events/search?name=&venue=&category=&from=&to=&minPrice=&maxPrice=&q= */
export const GET = route("user", async ({ db, req }) => {
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  return { data: searchEvents(db, sp) };
});
