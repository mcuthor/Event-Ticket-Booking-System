import { route } from "@/lib/http";
import { listUserBookings } from "@/services/bookingService";

export const GET = route("user", async ({ db, auth }) => ({ data: listUserBookings(db, auth.sub) }));
