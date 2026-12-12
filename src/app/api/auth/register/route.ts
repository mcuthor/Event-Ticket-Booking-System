import { signToken } from "@/lib/auth";
import { route } from "@/lib/http";
import { registerUser } from "@/services/authService";

export const POST = route("public", async ({ db, body }) => {
  const user = registerUser(db, await body());
  return { status: 201, data: { user, token: signToken(user) } };
});
