import "server-only"
import {and,asc,count,desc,eq,gt,isNotNull,isNull,lt,lte,max,sql} from "drizzle-orm"
import {chaptersTable as c,editionsTable as ed,volumesTable as vol,chapterContentsTable as cc,chapterPagesTable as cp,novelChapterRevisionsTable as nr} from "@/database/schema"
import { getDatabase, type Database } from "@/database"
import { type z } from "@gorth-com/structure/cores/zod"
import { chapterInput, chapterUpdate, publicationAction } from "@/schemas/reader"
import { rawReaderRows,rawReaderColumns, rawReaderError, rawCheckReaderEditor, type ReaderActor, rawAppendReaderEvent, rawLockReaderActor, type ReaderTransaction } from "@/models/index"
import { rawRequireEditionById } from "@/models/edition"
import { rawRequireStoryById, rawGetReaderStory,rawPublicReaderChapter } from "@/models/story"
import { rawFilterReaderPolicy, rawAssertReaderWriteAllowed } from "@/services/reader-policy"
import { rawInspectReaderAssets } from "@/services/reader-media"
import { cleanNovelText } from "@/utils/reader-formatter"
import { rawWriteReaderChapterSnapshot } from "@/models/novel-chapter-revision"

const chapterProjection={id:c.id,editionId:c.editionId,volumeId:c.volumeId,number:c.number,sortOrder:c.sortOrder,title:c.title,contentType:c.contentType,status:c.status,pageCount:c.pageCount,wordCount:c.wordCount,publishedAt:c.publishedAt,availableAt:c.availableAt,version:c.version,reviewRequested:c.reviewRequested,sourceNote:c.sourceNote,createdBy:c.createdByUserId,languageCode:ed.languageCode}

export async function rawListReaderChapters(
  actor: ReaderActor | null,
  editionId: string,
  page = 1,
  preview = false
) {
  const e = await rawRequireEditionById(editionId)
  if (!e) rawReaderError(404, "edition_not_found")
  if (preview) {
    if (!actor) rawReaderError(401, "unauthorized")
    await rawCheckReaderEditor(
      actor,
      String(e.story_id),
      String(e.language_code),
      false,
      undefined,
      e.translation_group_id ? String(e.translation_group_id) : null
    )
  }
  await rawGetReaderStory(actor, String(e.story_id), preview)
  const rows = await rawReaderRows(getDatabase().select(chapterProjection).from(c).innerJoin(ed,eq(ed.id,c.editionId)).where(and(eq(c.editionId,editionId),isNull(c.deletedAt),preview?undefined:rawPublicReaderChapter())).orderBy(asc(c.sortOrder),asc(c.id)).limit(51).offset((page-1)*50))
  return {
    data: preview
      ? rows.slice(0, 50)
      : await rawFilterReaderPolicy(rows.slice(0, 50)),
    hasMore: rows.length > 50,
    page,
  }
}

export async function rawCheckReaderChapterAccess(
  actor: ReaderActor | null,
  id: string,
  preview = false
) {
  const [raw] = await rawReaderRows(getDatabase().select({...chapterProjection,isAvailable:lte(c.availableAt,sql`clock_timestamp()`),storyId:ed.storyId,groupId:ed.translationGroupId}).from(c).innerJoin(ed,eq(ed.id,c.editionId)).where(and(eq(c.id,id),isNull(c.deletedAt),isNull(ed.deletedAt))))
  if (!raw) rawReaderError(404, "chapter_not_found")
  if (preview) {
    if (!actor) rawReaderError(401, "unauthorized")
    await rawCheckReaderEditor(
      actor,
      String(raw.storyId),
      String(raw.languageCode),
      false,
      undefined,
      raw.groupId ? String(raw.groupId) : null
    )
  } else if (raw.status !== "published" || !raw.isAvailable)
    rawReaderError(404, "chapter_not_found")
  const [premium] = await getDatabase().select({is_premium:c.isPremium}).from(c).where(eq(c.id,id))
  if (!preview && premium.is_premium)
    rawReaderError(403, "premium_chapter_unavailable")
  const { publication, editions } = await rawGetReaderStory(
    actor,
    String(raw.storyId),
    preview
  )
  if (!preview && !(await rawFilterReaderPolicy([raw])).length)
    rawReaderError(404, "chapter_not_found")
  return { raw, publication, editions }
}

export async function rawGetReaderChapter(
  actor: ReaderActor | null,
  id: string,
  preview = false
) {
  const { raw, publication, editions } = await rawCheckReaderChapterAccess(
    actor,
    id,
    preview
  )
  const [content, pages, neighbors] = await Promise.all([
    rawReaderRows(getDatabase().select({id:cc.id,chapterId:cc.chapterId,format:cc.format,text:cc.text}).from(cc).where(eq(cc.chapterId,id))),
    rawReaderRows(getDatabase().select({id:cp.id,pageNumber:cp.pageNumber,assetId:cp.mediaAssetId,width:cp.width,height:cp.height,alt:cp.altText,url:sql`${preview?"/internal/reader/studio/page/":"/internal/reader/page/"}||${cp.id}::text`}).from(cp).where(and(eq(cp.chapterId,id),isNotNull(cp.mediaAssetId))).orderBy(asc(cp.pageNumber),asc(cp.id))),
    Promise.all([getDatabase().select({id:c.id,title:c.title,number:c.number,direction:sql`'previous'`}).from(c).where(and(eq(c.editionId,String(raw.editionId)),lt(c.sortOrder,Number(raw.sortOrder)),rawPublicReaderChapter())).orderBy(desc(c.sortOrder),desc(c.id)).limit(1),getDatabase().select({id:c.id,title:c.title,number:c.number,direction:sql`'next'`}).from(c).where(and(eq(c.editionId,String(raw.editionId)),gt(c.sortOrder,Number(raw.sortOrder)),rawPublicReaderChapter())).orderBy(asc(c.sortOrder),asc(c.id)).limit(1)]).then(rows=>rows.flat()),
  ])
  let canReview = false
  if (preview && actor) {
    try {
      await rawCheckReaderEditor(
        actor,
        String(raw.storyId),
        String(raw.languageCode),
        true,
        undefined,
        raw.groupId ? String(raw.groupId) : null
      )
      canReview = true
    } catch (e) {
      if (!(e && typeof e === "object" && "status" in e && e.status === 403))
        throw e
    }
  }
  return {
    ...(preview ? { permissions: { review: canReview } } : {}),
    publication,
    edition: editions.find((e) => e.id === raw.editionId),
    chapter: raw,
    content: content[0] ?? null,
    pages,
    neighbors: await rawFilterReaderPolicy(neighbors),
  }
}

export async function rawCreateReaderChapter(
  actor: ReaderActor,
  editionId: string,
  input: z.infer<typeof chapterInput>
) {
  await rawAssertReaderWriteAllowed(actor)
  const v = chapterInput.parse(input)
  await rawInspectReaderAssets(
    v.pages.map((p) => p.assetId),
    actor.subject
  )
  return getDatabase().transaction(async (tx) => {
    await rawLockReaderActor(actor, tx)
    const e = await rawRequireEditionById(editionId, tx)
    await rawCheckReaderEditor(
      actor,
      String(e.story_id),
      String(e.language_code),
      false,
      tx,
      e.translation_group_id ? String(e.translation_group_id) : null
    )
    if (v.volumeId) {
      const [volume] = await tx.select({id:vol.id}).from(vol).where(and(eq(vol.id,v.volumeId),eq(vol.editionId,editionId)))
      if (!volume) rawReaderError(400, "volume_edition_mismatch")
    }
    const text = cleanNovelText(v.text),
      [chapter] = await tx.insert(c).values({editionId,volumeId:v.volumeId,slug:v.slug,number:v.number,sortOrder:v.sortOrder,title:v.title,contentType:v.contentType,createdByUserId:actor.id,pageCount:v.pages.length,wordCount:text.trim()?text.trim().split(/\s+/u).length:0,sourceNote:v.sourceNote}).returning({id:c.id,version:c.version})
    await tx.insert(cc).values({chapterId:chapter.id,format:"plain_text",text})
    for (let i = 0; i < v.pages.length; i++) {
      const p = v.pages[i]
      await tx.insert(cp).values({chapterId:chapter.id,pageNumber:i+1,imageUrl:"",mediaAssetId:p.assetId,width:p.width,height:p.height,altText:p.alt})
    }
    await rawWriteReaderChapterSnapshot(
      tx,
      chapter.id,
      actor,
      v.pages,
      text,
      1,
      v.contentType
    )
    return chapter
  })
}

export async function rawUpdateReaderChapter(
  actor: ReaderActor,
  id: string,
  input: z.infer<typeof chapterUpdate>,
  restoring = false
) {
  await rawAssertReaderWriteAllowed(actor)
  const v = chapterUpdate.parse(input)
  if (v.pages)
    await rawInspectReaderAssets(
      v.pages.map((p) => p.assetId),
      restoring ? undefined : actor.subject
    )
  return getDatabase().transaction(async (tx) => {
    await rawLockReaderActor(actor, tx)
    await tx.select({id:c.id}).from(c).where(eq(c.id,id)).for("update")
    const current = await rawRequireChapterById(id, tx),
      e = await rawRequireEditionById(String(current.edition_id), tx)
    await rawCheckReaderEditor(
      actor,
      String(e.story_id),
      String(e.language_code),
      false,
      tx,
      e.translation_group_id ? String(e.translation_group_id) : null
    )
    if (current.version !== v.version)
      rawReaderError(409, "chapter_version_conflict")
    if (v.volumeId) {
      const [volume] = await tx.select({id:vol.id}).from(vol).where(and(eq(vol.id,v.volumeId),eq(vol.editionId,String(e.id))))
      if (!volume) rawReaderError(400, "volume_edition_mismatch")
    }
    const [old] = await tx.select({text:cc.text}).from(cc).where(eq(cc.chapterId,id)),
      text = cleanNovelText(v.text ?? String(old?.text ?? ""))
    if (v.pages) {
      await tx.delete(cp).where(eq(cp.chapterId,id))
      for (let i = 0; i < v.pages.length; i++) {
        const p = v.pages[i]
        await tx.insert(cp).values({chapterId:id,pageNumber:i+1,imageUrl:"",mediaAssetId:p.assetId,width:p.width,height:p.height,altText:p.alt})
      }
    }
    const pages =
      v.pages ??
      (await tx.select({assetId:cp.mediaAssetId,width:cp.width,height:cp.height,alt:sql<string>`coalesce(${cp.altText},'')`}).from(cp).where(eq(cp.chapterId,id)).orderBy(asc(cp.pageNumber)))
    await tx.insert(cc).values({chapterId:id,format:"plain_text",text}).onConflictDoUpdate({target:cc.chapterId,set:{text,format:"plain_text",updatedAt:sql`clock_timestamp()`}})
    const [row] = await tx.update(c).set({slug:v.slug??c.slug,title:v.title??c.title,number:v.number??c.number,sortOrder:v.sortOrder??c.sortOrder,volumeId:v.volumeId===undefined?c.volumeId:v.volumeId,contentType:v.contentType??c.contentType,sourceNote:v.sourceNote??c.sourceNote,status:"draft",reviewRequested:false,pageCount:pages.length,wordCount:text.trim()?text.trim().split(/\s+/u).length:0,version:sql`${c.version}+1`,updatedAt:sql`clock_timestamp()`}).where(and(eq(c.id,id),eq(c.version,v.version))).returning({id:c.id,version:c.version})
    if (!row) rawReaderError(409, "chapter_version_conflict")
    await rawWriteReaderChapterSnapshot(
      tx,
      id,
      actor,
      pages,
      text,
      Number(row.version),
      String(v.contentType ?? current.content_type)
    )
    await rawAppendReaderEvent(
      tx,
      "chapter",
      id,
      Number(row.version),
      "chapter.updated",
      actor.id
    )
    return row
  })
}

export async function rawTransitionReaderChapter(
  actor: ReaderActor,
  id: string,
  input: z.infer<typeof publicationAction>
) {
  await rawAssertReaderWriteAllowed(actor)
  const v = publicationAction.parse(input)
  if (v.action === "restore") {
    if (!v.revision) rawReaderError(400, "revision_required")
    const current = await rawRequireChapterById(id),
      e = await rawRequireEditionById(String(current.edition_id))
    await rawCheckReaderEditor(
      actor,
      String(e.story_id),
      String(e.language_code),
      true,
      undefined,
      e.translation_group_id ? String(e.translation_group_id) : null
    )
    const [r] = await rawReaderRows(getDatabase().select(rawReaderColumns(nr)).from(nr).where(and(eq(nr.chapterId,id),eq(nr.revisionNumber,v.revision))))
    if (!r) rawReaderError(404, "revision_not_found")
    const snapshot = r.structured_content as {
      pages?: unknown[]
      contentType?: "text" | "images" | "mixed"
    }
    await rawInspectReaderAssets(
      (snapshot.pages ?? []).map((p) =>
        String((p as { assetId: string }).assetId)
      )
    )
    return rawUpdateReaderChapter(
      actor,
      id,
      {
        version: v.version,
        text: String(r.text ?? ""),
        pages: snapshot.pages as z.infer<typeof chapterInput>["pages"],
        contentType: snapshot.contentType,
      },
      true
    )
  }
  return getDatabase().transaction(async (tx) => {
    await rawLockReaderActor(actor, tx)
    await tx.select({id:c.id}).from(c).where(eq(c.id,id)).for("update")
    const current = await rawRequireChapterById(id, tx),
      e = await rawRequireEditionById(String(current.edition_id), tx)
    await rawCheckReaderEditor(
      actor,
      String(e.story_id),
      String(e.language_code),
      v.action !== "submit",
      tx,
      e.translation_group_id ? String(e.translation_group_id) : null
    )
    if (current.version !== v.version)
      rawReaderError(409, "chapter_version_conflict")
    const s = await rawRequireStoryById(String(e.story_id), tx)
    if (["publish", "schedule"].includes(v.action)) {
      if (s.publishing_state !== "published" || s.rights_status === "unknown")
        rawReaderError(409, "publish_story_first")
      const [content] = await tx.select({text:cc.text}).from(cc).where(eq(cc.chapterId,id))
      const [pages] = await tx.select({n:count()}).from(cp).where(and(eq(cp.chapterId,id),isNotNull(cp.mediaAssetId)))
      if (
        (current.content_type !== "images" && !String(content?.text ?? "").trim()) ||
        (current.content_type !== "text" && !Number(pages.n))
      )
        rawReaderError(409, "chapter_content_required")
      if (current.content_type !== "text") {
        const assets = await tx.select({media_asset_id:cp.mediaAssetId}).from(cp).where(eq(cp.chapterId,id)).orderBy(asc(cp.pageNumber))
        await rawInspectReaderAssets(
          assets.map((p) => String(p.media_asset_id))
        )
      }
      if (
        v.action === "schedule" &&
        (!v.availableAt || Date.parse(v.availableAt) <= Date.now())
      )
        rawReaderError(400, "future_schedule_required")
    }
    const status =
      v.action === "submit"
        ? "draft"
        : v.action === "publish"
          ? "published"
          : v.action === "schedule"
            ? "scheduled"
            : v.action === "hide"
              ? "hidden"
              : "removed"
    const [row] = await tx.update(c).set({status,reviewRequested:v.action==="submit",reviewedByUserId:v.action==="submit"?null:actor.id,publishedAt:v.action==="publish"?sql`clock_timestamp()`:c.publishedAt,availableAt:v.action==="publish"?sql`clock_timestamp()`:v.action==="schedule"?sql`${v.availableAt??null}::timestamp`:c.availableAt,version:sql`${c.version}+1`,updatedAt:sql`clock_timestamp()`}).where(and(eq(c.id,id),eq(c.version,v.version))).returning({id:c.id,version:c.version})
    if (!row) rawReaderError(409, "chapter_version_conflict")
    if (["publish", "schedule"].includes(v.action))
      await tx.update(nr).set({status:v.action==="publish"?"published":"review"}).where(and(eq(nr.chapterId,id),eq(nr.revisionNumber,tx.select({value:max(nr.revisionNumber)}).from(nr).where(eq(nr.chapterId,id)))))
    await rawAppendReaderEvent(
      tx,
      "chapter",
      id,
      Number(row.version),
      v.action === "publish" ? "chapter.published" : "chapter.updated",
      actor.id
    )
    return row
  })
}

export async function rawRequireChapterById(
  id: string,
  tx: Database | ReaderTransaction = getDatabase()
) {
  const [chapter] = await rawReaderRows(tx.select(rawReaderColumns(c)).from(c).where(and(eq(c.id,id),isNull(c.deletedAt))))
  if (!chapter) rawReaderError(404, "chapter_not_found")
  return chapter
}
export async function rawGetReaderPageAsset(id:string){
 const [row]=await getDatabase().select({chapter_id:cp.chapterId,media_asset_id:cp.mediaAssetId}).from(cp).where(and(eq(cp.id,id),isNotNull(cp.mediaAssetId)));return row
}
