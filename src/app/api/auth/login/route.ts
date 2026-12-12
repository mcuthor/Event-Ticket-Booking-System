import { signToken } from "@/lib/auth";
import { route } from "@/lib/http";
import { loginUser } from "@/services/authService";

export const POST = route("public", async ({ db, body }) => {
  const user = loginUser(db, await body());
  return { data: { user, token: signToken(user) } };
});
