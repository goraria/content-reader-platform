import "server-only"
import {and,desc,eq,isNotNull,sql} from "drizzle-orm"
import {readingProgressTable as table} from "@/database/schema"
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
  const [p] = await rawReaderRows(getDatabase().select({storyId:table.storyId,chapterId:table.chapterId,status:table.status,pageNumber:table.pageNumber,progressPercent:table.progressPercent,anchor:table.positionAnchor,inLibrary:table.inLibrary,version:table.version,lastReadAt:table.lastReadAt}).from(table).where(and(eq(table.userId,actor.id),eq(table.storyId,storyId))))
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
  const [row] = v.version===0 ? await getDatabase().insert(table).values({userId:actor.id,storyId:v.storyId,chapterId:v.chapterId??null,status:v.status??"reading",pageNumber:v.pageNumber??null,progressPercent:v.progressPercent??0,positionAnchor:v.anchor??null,inLibrary:v.inLibrary??false,lastReadAt:v.chapterId?sql`clock_timestamp()`:null,version:1}).onConflictDoNothing({target:[table.userId,table.storyId]}).returning({storyId:table.storyId,version:table.version}) : []
  if (row) return row
  const [updated] = await getDatabase().update(table).set({chapterId:v.chapterId===undefined?table.chapterId:v.chapterId??null,status:v.status??table.status,pageNumber:v.pageNumber??table.pageNumber,progressPercent:v.progressPercent===undefined?table.progressPercent:v.progressPercent,positionAnchor:v.anchor??table.positionAnchor,inLibrary:v.inLibrary??table.inLibrary,lastReadAt:v.chapterId?sql`clock_timestamp()`:table.lastReadAt,version:sql`${table.version}+1`,updatedAt:sql`clock_timestamp()`}).where(and(eq(table.userId,actor.id),eq(table.storyId,v.storyId),eq(table.version,v.version))).returning({storyId:table.storyId,version:table.version})
  if (!updated) rawReaderError(409, "progress_version_conflict")
  return updated
}

export async function rawListReaderLibrary(
  actor: ReaderActor,
  history = false,
  page = 1,
  category?: NonNullable<z.infer<typeof progressInput>["status"]>
) {
  const rows = await rawReaderRows(getDatabase().select({id:table.storyId,chapter:table.chapterId,category:table.status,pageNumber:table.pageNumber,anchor:table.positionAnchor,version:table.version,updatedAt:table.updatedAt}).from(table).where(and(eq(table.userId,actor.id),history?isNotNull(table.lastReadAt):eq(table.inLibrary,true),category?eq(table.status,category):undefined)).orderBy(desc(history?table.lastReadAt:table.updatedAt),desc(table.storyId)).limit(25).offset((page-1)*24))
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
    await getDatabase().update(table).set({lastReadAt:null,chapterId:null,pageNumber:null,positionAnchor:null,version:sql`${table.version}+1`}).where(and(eq(table.userId,actor.id),eq(table.storyId,storyId)))
  else
    await getDatabase().update(table).set({inLibrary:false,version:sql`${table.version}+1`}).where(and(eq(table.userId,actor.id),eq(table.storyId,storyId)))
  return { removed: true }
}

export async function rawClearReaderLibrary(
  actor: ReaderActor,
  history = false
) {
  if (history)
    await getDatabase().update(table).set({lastReadAt:null,chapterId:null,pageNumber:null,positionAnchor:null,version:sql`${table.version}+1`}).where(eq(table.userId,actor.id))
  else
    await getDatabase().update(table).set({inLibrary:false,version:sql`${table.version}+1`}).where(eq(table.userId,actor.id))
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
