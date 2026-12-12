import { idParam, route } from "@/lib/http";
import { cancelBooking } from "@/services/bookingService";

export const POST = route("user", async ({ db, auth, params }) => ({
  data: cancelBooking(db, auth.sub, idParam(params.id)),
}));
