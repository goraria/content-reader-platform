import "server-only"
import { sql, eq } from "drizzle-orm"
import { rawReaderRows, type ReaderTransaction } from "@/models/index"
import { getDatabase } from "@/database"
import { userTable } from "@/database/schema"
import { authUserSchema } from "@/schemas/user"
import { formatLocalUser } from "@/utils/formatter"

export async function hasUserByIdWithReaderAccess(id: string, tx: ReaderTransaction) {
  const [user] = await rawReaderRows(
    sql`SELECT id FROM "user" WHERE id=${id}::uuid AND status='active' AND sso_status='active' AND deleted_at IS NULL AND (banned_at IS NULL OR ban_expires<clock_timestamp())`,
    tx
  )
  return Boolean(user)
}

export async function rawGetUserByExternalId(externalUserId: string) {
  const [user] = await getDatabase()
    .select()
    .from(userTable)
    .where(eq(userTable.externalUserId, externalUserId))
    .limit(1)
  return user ?? null
}

export async function rawGetCurrentUser(externalUserId: string) {
  const user = await rawGetUserByExternalId(externalUserId)
  return user ? formatLocalUser(user) : null
}

export async function rawSyncUser(rawInput: unknown) {
  const input = authUserSchema.parse(rawInput)
  // Match the immutable SSO subject, never rebind an account by email.
  const existing = await rawGetUserByExternalId(input.externalUserId)
  const now = new Date()
  const profile = {
    name: input.name,
    username: input.username ?? existing?.username ?? null,
    email: input.email,
    image: input.image === undefined ? (existing?.image ?? null) : input.image,
    lastSeenAt: now,
    syncedAt: now,
    updatedAt: now,
  }
  const [user] = existing
    ? await getDatabase()
        .update(userTable)
        .set(profile)
        .where(eq(userTable.id, existing.id))
        .returning()
    : await getDatabase()
        .insert(userTable)
        .values({
          ...profile,
          externalUserId: input.externalUserId,
        })
        .returning()
  if (!user) throw new Error("user_sync_failed")
  // Local roles, bans and status are never overwritten from the SSO profile.
  return formatLocalUser(user)
}

export async function rawListReaderCollaborators(q: string, page = 1) {
  return rawReaderRows(
    sql`SELECT id,name,image,username FROM "user" WHERE status='active' AND sso_status='active' AND deleted_at IS NULL AND strpos(lower(name),lower(${q}))>0 ORDER BY name,id LIMIT 40 OFFSET ${(page - 1) * 40}`
  )
}
