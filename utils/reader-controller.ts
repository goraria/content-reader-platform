import "server-only"
import type { Event } from "@/modules/utils/interface"
import { rawGetUserByExternalId } from "@/models/user"
import { rawReaderError, type ReaderActor } from "@/models/index"
export async function readerActor(
  c: Event,
  optional = false
): Promise<ReaderActor | null> {
  const auth = c.get("auth")
  if (!auth) {
    if (optional) return null
    rawReaderError(401, "unauthorized")
  }
  const user = await rawGetUserByExternalId(auth.user.id)
  if (!user || user.status !== "active" || user.deletedAt)
    rawReaderError(403, "local_user_required")
  return {
    id: user.id,
    subject: user.externalUserId,
    isAdmin: ["admin", "master"].includes(user.role),
  }
}
export async function readerJson(c: Event) {
  if (!/^application\/json(?:\s*;|$)/i.test(c.req.header("content-type") ?? ""))
    rawReaderError(415, "json_required")
  try {
    return await c.req.json<unknown>()
  } catch {
    rawReaderError(400, "invalid_json")
  }
}
