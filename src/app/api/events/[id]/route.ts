import { idParam, route } from "@/lib/http";
import { deleteEvent, updateEvent } from "@/services/eventService";

export const PUT = route("admin", async ({ db, params, body }) => ({
  data: updateEvent(db, idParam(params.id), await body()),
}));

export const DELETE = route("admin", async ({ db, params }) => {
  deleteEvent(db, idParam(params.id));
  return { data: { message: "Event deleted" } };
});
