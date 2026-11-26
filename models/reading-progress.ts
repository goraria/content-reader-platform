import "server-only"
import { sql } from "drizzle-orm"
import { type z } from "@gorth-com/structure/cores/zod"
import { getDatabase } from "@/database"
import { progressInput, importInput } from "@/schemas/reader"
import { rawReaderRows, rawReaderError, type ReaderActor } from "@/models/index"
import { rawGetReaderStory } from "@/models/story"
import { rawGetReaderChapter } from "@/models/chapter"

export async function rawGetReaderProgress(
  actor: ReaderActor,
  storyId: string
) {
  const [p] = await rawReaderRows(
    sql`SELECT story_id AS "storyId",chapter_id AS "chapterId",status,page_number AS "pageNumber",progress_percent AS "progressPercent",position_anchor AS anchor,in_library AS "inLibrary",version,last_read_at AS "lastReadAt" FROM reading_progress WHERE user_id=${actor.id}::uuid AND story_id=${storyId}::uuid`
  )
  return p ?? null
}

export async function rawSaveReaderProgress(
  actor: ReaderActor,
  input: z.infer<typeof progressInput>
) {
  const v = progressInput.parse(input)
  await rawGetReaderStory(actor, v.storyId)
  if (v.chapterId) {
    const data = await rawGetReaderChapter(actor, v.chapterId)
    if (data.publication.id !== v.storyId)
      rawReaderError(400, "progress_story_mismatch")
    if (
      v.pageNumber !== undefined &&
      v.pageNumber > Math.max(data.pages.length, 1)
    )
      rawReaderError(400, "invalid_page_position")
  }
  const [row] = await rawReaderRows(
    sql`INSERT INTO reading_progress(user_id,story_id,chapter_id,status,page_number,progress_percent,position_anchor,in_library,last_read_at,version) SELECT ${actor.id}::uuid,${v.storyId}::uuid,${v.chapterId ?? null}::uuid,${v.status ?? "reading"},${v.pageNumber ?? null},${v.progressPercent ?? 0},${v.anchor ?? null},${v.inLibrary ?? false},CASE WHEN ${Boolean(v.chapterId)} THEN clock_timestamp() ELSE NULL END,1 WHERE ${v.version === 0} ON CONFLICT(user_id,story_id) DO NOTHING RETURNING story_id AS "storyId",version`
  )
  if (row) return row
  const [updated] = await rawReaderRows(
    sql`UPDATE reading_progress SET chapter_id=CASE WHEN ${v.chapterId !== undefined} THEN ${v.chapterId ?? null}::uuid ELSE chapter_id END,status=coalesce(${v.status ?? null}::reading_status_enum,status),page_number=coalesce(${v.pageNumber ?? null},page_number),progress_percent=coalesce(${v.progressPercent ?? null},progress_percent),position_anchor=coalesce(${v.anchor ?? null},position_anchor),in_library=coalesce(${v.inLibrary ?? null},in_library),last_read_at=CASE WHEN ${Boolean(v.chapterId)} THEN clock_timestamp() ELSE last_read_at END,version=version+1,updated_at=clock_timestamp() WHERE user_id=${actor.id}::uuid AND story_id=${v.storyId}::uuid AND version=${v.version} RETURNING story_id AS "storyId",version`
  )
  if (!updated) rawReaderError(409, "progress_version_conflict")
  return updated
}

export async function rawListReaderLibrary(
  actor: ReaderActor,
  history = false,
  page = 1
) {
  const rows = await rawReaderRows(
    sql`SELECT story_id AS id,chapter_id AS chapter,status AS category,page_number AS "pageNumber",position_anchor AS anchor,version,updated_at AS "updatedAt" FROM reading_progress WHERE user_id=${actor.id}::uuid AND ${history ? sql`last_read_at IS NOT NULL` : sql`in_library`} ORDER BY ${history ? sql`last_read_at` : sql`updated_at`} DESC,id DESC LIMIT 25 OFFSET ${(page - 1) * 24}`
  )
  const data: Record<string, unknown>[] = []
  for (const p of rows.slice(0, 24)) {
    try {
      const s = await rawGetReaderStory(actor, String(p.id))
      data.push({ ...p, source: "gorth", publication: s.publication })
    } catch (e) {
      if (!(e && typeof e === "object" && "status" in e && e.status === 404))
        throw e
    }
  }
  return { data, hasMore: rows.length > 24, page }
}

export async function rawRemoveReaderLibrary(
  actor: ReaderActor,
  storyId: string,
  history = false
) {
  if (history)
    await getDatabase().execute(
      sql`UPDATE reading_progress SET last_read_at=NULL,chapter_id=NULL,page_number=NULL,position_anchor=NULL,version=version+1 WHERE user_id=${actor.id}::uuid AND story_id=${storyId}::uuid`
    )
  else
    await getDatabase().execute(
      sql`UPDATE reading_progress SET in_library=false,version=version+1 WHERE user_id=${actor.id}::uuid AND story_id=${storyId}::uuid`
    )
  return { removed: true }
}

export async function rawClearReaderLibrary(
  actor: ReaderActor,
  history = false
) {
  if (history)
    await getDatabase().execute(
      sql`UPDATE reading_progress SET last_read_at=NULL,chapter_id=NULL,page_number=NULL,position_anchor=NULL,version=version+1 WHERE user_id=${actor.id}::uuid`
    )
  else
    await getDatabase().execute(
      sql`UPDATE reading_progress SET in_library=false,version=version+1 WHERE user_id=${actor.id}::uuid`
    )
  return { removed: true }
}

export async function rawImportReaderGuest(
  actor: ReaderActor,
  input: z.infer<typeof importInput>
) {
  const v = importInput.parse(input)
  let imported = 0,
    skipped = 0
  for (const entry of new Map(v.entries.map((e) => [e.storyId, e])).values()) {
    if (await rawGetReaderProgress(actor, entry.storyId)) {
      skipped++
      continue
    }
    try {
      await rawSaveReaderProgress(actor, { ...entry, version: 0 })
      imported++
    } catch (e) {
      if (
        e &&
        typeof e === "object" &&
        "status" in e &&
        [404, 409].includes(Number(e.status))
      )
        skipped++
      else throw e
    }
  }
  return { imported, skipped }
}
