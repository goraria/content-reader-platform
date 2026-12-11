import "server-only"
import { and, eq, exists, getColumns, inArray, isNotNull, or, sql } from "drizzle-orm"
import type { PgTable, AnyPgColumn } from "drizzle-orm/pg-core"
import { readerEditorsTable as editors, readerGroupMembersTable as members, readerOutboxTable } from "@/database/schema"
import { getDatabase, type Database } from "@/database"
import { formatReaderValue } from "@/utils/reader-formatter"
import { rawRequireStoryById } from "@/models/story"
import { hasUserByIdWithReaderAccess } from "@/models/user"

export class ReaderError extends Error {
  constructor(
    readonly status: number,
    readonly code: string
  ) {
    super(code)
    this.name = "ReaderError"
  }
}

export function rawReaderError(status: number, code: string): never {
  throw new ReaderError(status, code)
}

export interface ReaderActor {
  id: string
  subject: string
  isAdmin: boolean
}

export type ReaderTransaction = Parameters<
  Parameters<Database["transaction"]>[0]
>[0]

export async function rawReaderRows<
  T extends Record<string, unknown> = Record<string, unknown>,
>(
  query: PromiseLike<unknown[]>,
): Promise<T[]> {
  return formatReaderValue(await query) as T[]
}

export function rawReaderColumns(table: PgTable): Record<string, AnyPgColumn> {
  return Object.fromEntries(Object.values(getColumns(table)).map(column => [column.name, column]))
}

export async function rawLockReaderActor(
  actor: ReaderActor,
  tx: ReaderTransaction
) {
  await tx.select({ lock: sql`pg_advisory_xact_lock(hashtextextended(${actor.id},0))` }).from(sql`(values (1)) as lock_scope(value)`)
  if (!(await hasUserByIdWithReaderAccess(actor.id, tx)))
    rawReaderError(403, "account_restricted")
}

export async function rawCheckReaderEditor(
  actor: ReaderActor,
  storyId: string,
  language = "*",
  review = false,
  tx: Database | ReaderTransaction = getDatabase(),
  editionGroupId?: string | null
) {
  const s = await rawRequireStoryById(storyId, tx)
  if (actor.isAdmin || s.owner_user_id === actor.id) return s
  const [permission] = await tx.select({ id: editors.id }).from(editors).where(and(
    eq(editors.storyId, storyId), language === "*" ? undefined : inArray(editors.languageCode, ["*", language]),
    review ? eq(editors.role, "reviewer") : inArray(editors.role, ["editor", "reviewer"]),
    editionGroupId === undefined ? undefined : editionGroupId === null ? isNotNull(editors.userId) : or(isNotNull(editors.userId), eq(editors.groupId, editionGroupId)),
    or(eq(editors.userId, actor.id), exists(tx.select({ id: members.id }).from(members).where(and(
      eq(members.groupId, editors.groupId), eq(members.userId, actor.id),
      review ? inArray(members.role, ["owner", "manager", "reviewer"]) : undefined,
    )))),
  )).limit(1)
  if (!permission) rawReaderError(403, "editor_permission_required")
  return s
}

export async function rawCheckReaderOwner(
  actor: ReaderActor,
  storyId: string,
  tx: Database | ReaderTransaction = getDatabase()
) {
  const s = await rawRequireStoryById(storyId, tx)
  if (!actor.isAdmin && s.owner_user_id !== actor.id)
    rawReaderError(403, "story_owner_required")
  return s
}

export async function rawAppendReaderEvent(
  tx: ReaderTransaction,
  type: "story" | "chapter",
  id: string,
  version: number,
  event: string,
  actorId: string
) {
  await tx.insert(readerOutboxTable).values({ resourceType: type, resourceId: id, actorId, eventType: event, revision: version }).onConflictDoNothing()
}
