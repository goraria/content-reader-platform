import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import { rawGetCurrentUser as getCurrentUserServices } from "@/models/user"

export async function actGetCurrentUser(context: Context<ApiEnv>) {
  const user = await getCurrentUserServices(context.get("auth").user.id)
  return user
    ? context.json({ data: user }, 200)
    : context.json({ error: "user_not_found" }, 404)
}
