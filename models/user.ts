import "server-only"
import { and, asc, eq, isNull, lt, or, sql } from "drizzle-orm"
import { type ReaderTransaction } from "@/models/index"
import { getDatabase } from "@/database"
import { userTable } from "@/database/schema"
import { authUserSchema } from "@/schemas/user"
import { formatLocalUser } from "@gorth-com/structure/utils/formatter"

export async function hasUserByIdWithReaderAccess(id: string, tx: ReaderTransaction) {
  const [user] = await tx.select({ id: userTable.id }).from(userTable).where(and(
    eq(userTable.id, id), eq(userTable.status, "active"), eq(userTable.ssoStatus, "active"),
    isNull(userTable.deletedAt), or(isNull(userTable.bannedAt), lt(userTable.banExpires, sql`clock_timestamp()`)),
  ))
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
  return getDatabase().select({ id: userTable.id, name: userTable.name,
    image: userTable.image, username: userTable.username,
  }).from(userTable).where(and(eq(userTable.status, "active"), eq(userTable.ssoStatus, "active"),
    isNull(userTable.deletedAt), sql`strpos(lower(${userTable.name}), lower(${q})) > 0`,
  )).orderBy(asc(userTable.name), asc(userTable.id)).limit(40).offset((page - 1) * 40)
}
