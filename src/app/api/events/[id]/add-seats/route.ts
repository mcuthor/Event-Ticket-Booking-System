import { idParam, route } from "@/lib/http";
import { addSeats } from "@/services/eventService";

export const POST = route("admin", async ({ db, params, body }) => {
  const { seats } = await body();
  return { data: addSeats(db, idParam(params.id), seats) };
});
