import "server-only"
import { sql } from "drizzle-orm"
import { getDatabase, type Database } from "@/database"
import { type z } from "@gorth-com/structure/cores/zod"
import { chapterInput, chapterUpdate, publicationAction } from "@/schemas/reader"
import { rawReaderRows, rawReaderError, rawCheckReaderEditor, type ReaderActor, rawAppendReaderEvent, rawLockReaderActor, type ReaderTransaction } from "@/models/index"
import { rawRequireEditionById } from "@/models/edition"
import { rawRequireStoryById, rawGetReaderStory } from "@/models/story"
import { rawFilterReaderPolicy, rawAssertReaderWriteAllowed } from "@/services/reader-policy"
import { chapterProjection } from "@/schemas/reader-selection"
import { rawInspectReaderAssets } from "@/services/reader-media"
import { cleanNovelText } from "@/utils/reader-formatter"
import { rawWriteReaderChapterSnapshot } from "@/models/novel-chapter-revision"

export async function rawListReaderChapters(
  actor: ReaderActor | null,
  editionId: string,
  page = 1,
  preview = false
) {
  const [e] = await rawReaderRows(
    sql`SELECT * FROM edition WHERE id=${editionId}::uuid AND deleted_at IS NULL`
  )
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
  const rows = await rawReaderRows(
    sql`SELECT ${chapterProjection} FROM chapter c JOIN edition e ON e.id=c.edition_id WHERE c.edition_id=${editionId}::uuid AND c.deleted_at IS NULL AND ${preview ? sql`true` : sql`c.status='published' AND c.available_at<=clock_timestamp() AND NOT c.is_premium`} ORDER BY c.sort_order,c.id LIMIT 51 OFFSET ${(page - 1) * 50}`
  )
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
  const [raw] = await rawReaderRows(
    sql`SELECT ${chapterProjection},(c.available_at<=clock_timestamp()) AS "isAvailable",e.story_id AS "storyId",e.translation_group_id AS "groupId" FROM chapter c JOIN edition e ON e.id=c.edition_id WHERE c.id=${id}::uuid AND c.deleted_at IS NULL AND e.deleted_at IS NULL`
  )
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
  const [premium] = await rawReaderRows(
    sql`SELECT is_premium FROM chapter WHERE id=${id}::uuid`
  )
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
    rawReaderRows(
      sql`SELECT id,chapter_id AS "chapterId",format,text FROM chapter_content WHERE chapter_id=${id}::uuid`
    ),
    rawReaderRows(
      sql`SELECT id,page_number AS "pageNumber",media_asset_id AS "assetId",width,height,alt_text AS alt,${preview ? "/reader/studio/page/" : "/reader/page/"}||id::text AS url FROM chapter_page WHERE chapter_id=${id}::uuid AND media_asset_id IS NOT NULL ORDER BY page_number,id`
    ),
    rawReaderRows(
      sql`(SELECT c.id,c.title,c.number,'previous' AS direction FROM chapter c WHERE c.edition_id=${raw.editionId}::uuid AND c.sort_order<${raw.sortOrder} AND c.deleted_at IS NULL AND c.status='published' AND c.available_at<=clock_timestamp() AND NOT c.is_premium ORDER BY c.sort_order DESC,c.id DESC LIMIT 1) UNION ALL (SELECT c.id,c.title,c.number,'next' AS direction FROM chapter c WHERE c.edition_id=${raw.editionId}::uuid AND c.sort_order>${raw.sortOrder} AND c.deleted_at IS NULL AND c.status='published' AND c.available_at<=clock_timestamp() AND NOT c.is_premium ORDER BY c.sort_order,c.id LIMIT 1)`
    ),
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
      const [vol] = await rawReaderRows(
        sql`SELECT 1 FROM volume WHERE id=${v.volumeId}::uuid AND edition_id=${editionId}::uuid`,
        tx
      )
      if (!vol) rawReaderError(400, "volume_edition_mismatch")
    }
    const text = cleanNovelText(v.text),
      [c] = await rawReaderRows(
        sql`INSERT INTO chapter(edition_id,volume_id,slug,number,sort_order,title,content_type,created_by_user_id,page_count,word_count,source_note) VALUES(${editionId}::uuid,${v.volumeId}::uuid,${v.slug},${v.number},${v.sortOrder},${v.title},${v.contentType},${actor.id}::uuid,${v.pages.length},${text.trim() ? text.trim().split(/\s+/u).length : 0},${v.sourceNote}) RETURNING id,version`,
        tx
      )
    await tx.execute(
      sql`INSERT INTO chapter_content(chapter_id,format,text) VALUES(${c.id}::uuid,'plain_text',${text})`
    )
    for (let i = 0; i < v.pages.length; i++) {
      const p = v.pages[i]
      await tx.execute(
        sql`INSERT INTO chapter_page(chapter_id,page_number,image_url,media_asset_id,width,height,alt_text) VALUES(${c.id}::uuid,${i + 1},'',${p.assetId}::uuid,${p.width},${p.height},${p.alt})`
      )
    }
    await rawWriteReaderChapterSnapshot(
      tx,
      String(c.id),
      actor,
      v.pages,
      text,
      1,
      v.contentType
    )
    return c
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
    await tx.execute(
      sql`SELECT id FROM chapter WHERE id=${id}::uuid FOR UPDATE`
    )
    const c = await rawRequireChapterById(id, tx),
      e = await rawRequireEditionById(String(c.edition_id), tx)
    await rawCheckReaderEditor(
      actor,
      String(e.story_id),
      String(e.language_code),
      false,
      tx,
      e.translation_group_id ? String(e.translation_group_id) : null
    )
    if (c.version !== v.version)
      rawReaderError(409, "chapter_version_conflict")
    if (v.volumeId) {
      const [vol] = await rawReaderRows(
        sql`SELECT 1 FROM volume WHERE id=${v.volumeId}::uuid AND edition_id=${e.id}::uuid`,
        tx
      )
      if (!vol) rawReaderError(400, "volume_edition_mismatch")
    }
    const [old] = await rawReaderRows(
        sql`SELECT text FROM chapter_content WHERE chapter_id=${id}::uuid`,
        tx
      ),
      text = cleanNovelText(v.text ?? String(old?.text ?? ""))
    if (v.pages) {
      await tx.execute(
        sql`DELETE FROM chapter_page WHERE chapter_id=${id}::uuid`
      )
      for (let i = 0; i < v.pages.length; i++) {
        const p = v.pages[i]
        await tx.execute(
          sql`INSERT INTO chapter_page(chapter_id,page_number,image_url,media_asset_id,width,height,alt_text) VALUES(${id}::uuid,${i + 1},'',${p.assetId}::uuid,${p.width},${p.height},${p.alt})`
        )
      }
    }
    const pages =
      v.pages ??
      (await rawReaderRows(
        sql`SELECT media_asset_id AS "assetId",width,height,coalesce(alt_text,'') AS alt FROM chapter_page WHERE chapter_id=${id}::uuid ORDER BY page_number`,
        tx
      ))
    await tx.execute(
      sql`INSERT INTO chapter_content(chapter_id,format,text) VALUES(${id}::uuid,'plain_text',${text}) ON CONFLICT(chapter_id) DO UPDATE SET text=EXCLUDED.text,format='plain_text',updated_at=clock_timestamp()`
    )
    const [row] = await rawReaderRows(
      sql`UPDATE chapter SET slug=${v.slug ?? c.slug},title=${v.title ?? c.title},number=${v.number ?? c.number},sort_order=${v.sortOrder ?? c.sort_order},volume_id=${v.volumeId === undefined ? c.volume_id : v.volumeId}::uuid,content_type=${v.contentType ?? c.content_type},source_note=${v.sourceNote ?? c.source_note},status='draft',review_requested=false,page_count=${pages.length},word_count=${text.trim() ? text.trim().split(/\s+/u).length : 0},version=version+1,updated_at=clock_timestamp() WHERE id=${id}::uuid AND version=${v.version} RETURNING id,version`,
      tx
    )
    if (!row) rawReaderError(409, "chapter_version_conflict")
    await rawWriteReaderChapterSnapshot(
      tx,
      id,
      actor,
      pages,
      text,
      Number(row.version),
      String(v.contentType ?? c.content_type)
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
    const c = await rawRequireChapterById(id),
      e = await rawRequireEditionById(String(c.edition_id))
    await rawCheckReaderEditor(
      actor,
      String(e.story_id),
      String(e.language_code),
      true,
      undefined,
      e.translation_group_id ? String(e.translation_group_id) : null
    )
    const [r] = await rawReaderRows(
      sql`SELECT * FROM novel_chapter_revision WHERE chapter_id=${id}::uuid AND revision_number=${v.revision}`
    )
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
    await tx.execute(
      sql`SELECT id FROM chapter WHERE id=${id}::uuid FOR UPDATE`
    )
    const c = await rawRequireChapterById(id, tx),
      e = await rawRequireEditionById(String(c.edition_id), tx)
    await rawCheckReaderEditor(
      actor,
      String(e.story_id),
      String(e.language_code),
      v.action !== "submit",
      tx,
      e.translation_group_id ? String(e.translation_group_id) : null
    )
    if (c.version !== v.version)
      rawReaderError(409, "chapter_version_conflict")
    const s = await rawRequireStoryById(String(e.story_id), tx)
    if (["publish", "schedule"].includes(v.action)) {
      if (s.publishing_state !== "published" || s.rights_status === "unknown")
        rawReaderError(409, "publish_story_first")
      const [content] = await rawReaderRows(
        sql`SELECT text FROM chapter_content WHERE chapter_id=${id}::uuid`,
        tx
      )
      const [pages] = await rawReaderRows(
        sql`SELECT count(*)::int n FROM chapter_page WHERE chapter_id=${id}::uuid AND media_asset_id IS NOT NULL`,
        tx
      )
      if (
        (c.content_type !== "images" && !String(content?.text ?? "").trim()) ||
        (c.content_type !== "text" && !Number(pages.n))
      )
        rawReaderError(409, "chapter_content_required")
      if (c.content_type !== "text") {
        const assets = await rawReaderRows(
          sql`SELECT media_asset_id FROM chapter_page WHERE chapter_id=${id}::uuid ORDER BY page_number`,
          tx
        )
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
    const [row] = await rawReaderRows(
      sql`UPDATE chapter SET status=${status},review_requested=${v.action === "submit"},reviewed_by_user_id=${v.action === "submit" ? null : actor.id}::uuid,published_at=CASE WHEN ${v.action === "publish"} THEN clock_timestamp() ELSE published_at END,available_at=CASE WHEN ${v.action === "publish"} THEN clock_timestamp() WHEN ${v.action === "schedule"} THEN ${v.availableAt ?? null}::timestamp ELSE available_at END,version=version+1,updated_at=clock_timestamp() WHERE id=${id}::uuid AND version=${v.version} RETURNING id,version`,
      tx
    )
    if (!row) rawReaderError(409, "chapter_version_conflict")
    if (["publish", "schedule"].includes(v.action))
      await tx.execute(
        sql`UPDATE novel_chapter_revision SET status=${v.action === "publish" ? "published" : "review"}::novel_revision_status_enum WHERE chapter_id=${id}::uuid AND revision_number=(SELECT max(revision_number) FROM novel_chapter_revision WHERE chapter_id=${id}::uuid)`
      )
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
  tx: Pick<Database, "execute"> | ReaderTransaction = getDatabase()
) {
  const [c] = await rawReaderRows(
    sql`SELECT * FROM chapter WHERE id=${id}::uuid AND deleted_at IS NULL`,
    tx
  )
  if (!c) rawReaderError(404, "chapter_not_found")
  return c
}
