import { idParam, route } from "@/lib/http";
import { bookTickets } from "@/services/bookingService";

export const POST = route("user", async ({ db, auth, params, body }) => {
  const { tickets } = await body();
  return { status: 201, data: bookTickets(db, auth.sub, idParam(params.id), tickets) };
});
