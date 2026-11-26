import "server-only"
import { sql, type SQL } from "drizzle-orm"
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
  query: SQL,
  db: Pick<Database, "execute"> | ReaderTransaction = getDatabase()
): Promise<T[]> {
  return formatReaderValue(Array.from(await db.execute(query))) as T[]
}

export async function rawLockReaderActor(
  actor: ReaderActor,
  tx: ReaderTransaction
) {
  await tx.execute(
    sql`SELECT pg_advisory_xact_lock(hashtextextended(${actor.id},0))`
  )
  if (!(await hasUserByIdWithReaderAccess(actor.id, tx)))
    rawReaderError(403, "account_restricted")
}

export async function rawCheckReaderEditor(
  actor: ReaderActor,
  storyId: string,
  language = "*",
  review = false,
  tx: Pick<Database, "execute"> | ReaderTransaction = getDatabase(),
  editionGroupId?: string | null
) {
  const s = await rawRequireStoryById(storyId, tx)
  if (actor.isAdmin || s.owner_user_id === actor.id) return s
  const [permission] = await rawReaderRows(
    sql`SELECT 1 FROM reader_editor r WHERE r.story_id=${storyId}::uuid AND ${language === "*" ? sql`true` : sql`r.language_code IN ('*',${language})`} AND ${review ? sql`r.role='reviewer'` : sql`r.role IN ('editor','reviewer')`} AND ${editionGroupId === undefined ? sql`true` : editionGroupId === null ? sql`r.user_id IS NOT NULL` : sql`(r.user_id IS NOT NULL OR r.group_id=${editionGroupId}::uuid)`} AND (r.user_id=${actor.id}::uuid OR EXISTS(SELECT 1 FROM reader_group_member m WHERE m.group_id=r.group_id AND m.user_id=${actor.id}::uuid AND ${review ? sql`m.role IN ('owner','manager','reviewer')` : sql`true`}))`,
    tx
  )
  if (!permission) rawReaderError(403, "editor_permission_required")
  return s
}

export async function rawCheckReaderOwner(
  actor: ReaderActor,
  storyId: string,
  tx: Pick<Database, "execute"> | ReaderTransaction = getDatabase()
) {
  const s = await rawRequireStoryById(storyId, tx)
  if (!actor.isAdmin && s.owner_user_id !== actor.id)
    rawReaderError(403, "story_owner_required")
  return s
}

export function rawReaderPublicSql(alias: SQL = sql`s`) {
  return sql`${alias}.deleted_at IS NULL AND ${alias}.publishing_state='published' AND ${alias}.status<>'draft' AND ${alias}.published_at<=clock_timestamp() AND ${alias}.rights_status<>'unknown'`
}

export async function rawAppendReaderEvent(
  tx: ReaderTransaction,
  type: "story" | "chapter",
  id: string,
  version: number,
  event: string,
  actorId: string
) {
  await tx.execute(
    sql`INSERT INTO reader_outbox(resource_type,resource_id,actor_id,event_type,revision) VALUES(${type},${id}::uuid,${actorId}::uuid,${event},${version}) ON CONFLICT DO NOTHING`
  )
}
