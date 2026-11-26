import "server-only"
import { sql } from "drizzle-orm"
import { getDatabase, type Database } from "@/database"
import { type z } from "@gorth-com/structure/cores/zod"
import { readerPageQuery, storyInput, storyUpdate, publicationAction, referenceInput } from "@/schemas/reader"
import { rawReaderRows, rawReaderError, rawReaderPublicSql, rawCheckReaderEditor, type ReaderActor, rawCheckReaderOwner, rawAppendReaderEvent, rawLockReaderActor, type ReaderTransaction } from "@/models/index"
import { hasReaderPreferenceByUserIdWithMatureAccess } from "@/models/reader-preference"
import { rawFilterReaderPolicy, rawAssertReaderWriteAllowed } from "@/services/reader-policy"
import { storyProjection } from "@/schemas/reader-selection"
import { rawInspectReaderAssets } from "@/services/reader-media"

export async function rawListReaderCatalog(
  actor: ReaderActor | null,
  input: z.input<typeof readerPageQuery> = {}
) {
  const q = readerPageQuery.parse(input),
    adult = await hasReaderPreferenceByUserIdWithMatureAccess(actor?.id),
    include = q.tags.split(",").filter(Boolean),
    exclude = q.exclude.split(",").filter(Boolean)
  const where = sql`${rawReaderPublicSql()} AND ${adult ? sql`true` : sql`s.rating IN ('everyone','teen')`} ${q.collection ? sql`AND ${q.collection === "novel" ? sql`s.type IN ('novel','web_novel','light_novel')` : sql`s.type NOT IN ('novel','web_novel','light_novel')`}` : sql``} ${q.type ? sql`AND s.type=${q.type}` : sql``} ${q.status ? sql`AND s.status=${q.status}` : sql``} ${q.rating ? sql`AND s.rating=${q.rating}` : sql``} ${q.year ? sql`AND s.release_year=${q.year}` : sql``} ${q.language ? sql`AND EXISTS(SELECT 1 FROM edition e WHERE e.story_id=s.id AND e.language_code=${q.language} AND e.deleted_at IS NULL)` : sql``} ${q.author ? sql`AND EXISTS(SELECT 1 FROM story_contributor sc JOIN contributor co ON co.id=sc.contributor_id WHERE sc.story_id=s.id AND (co.id::text=${q.author} OR co.slug=${q.author}))` : sql``} ${q.group ? sql`AND EXISTS(SELECT 1 FROM edition e WHERE e.story_id=s.id AND e.translation_group_id=${q.group}::uuid AND e.deleted_at IS NULL)` : sql``} AND (strpos(lower(s.title||' '||coalesce(s.description,'')),lower(${q.q}))>0 OR EXISTS(SELECT 1 FROM story_localization l WHERE l.story_id=s.id AND strpos(lower(l.title||' '||array_to_string(l.alternative_titles,' ')),lower(${q.q}))>0)) ${include.map((tag) => sql`AND (EXISTS(SELECT 1 FROM story_tag st JOIN tag t ON t.id=st.tag_id WHERE st.story_id=s.id AND lower(t.name)=lower(${tag})) OR EXISTS(SELECT 1 FROM story_genre sg JOIN genre g ON g.id=sg.genre_id WHERE sg.story_id=s.id AND lower(g.name)=lower(${tag})))`).reduce((a, b) => sql`${a} ${b}`, sql``)} ${exclude.map((tag) => sql`AND NOT EXISTS(SELECT 1 FROM story_tag st JOIN tag t ON t.id=st.tag_id WHERE st.story_id=s.id AND lower(t.name)=lower(${tag})) AND NOT EXISTS(SELECT 1 FROM story_genre sg JOIN genre g ON g.id=sg.genre_id WHERE sg.story_id=s.id AND lower(g.name)=lower(${tag}))`).reduce((a, b) => sql`${a} ${b}`, sql``)}`
  const sort =
    q.sort === "title"
      ? sql`s.title,s.id`
      : q.sort === "created"
        ? sql`s.created_at DESC,s.id DESC`
        : q.sort === "latest"
          ? sql`(SELECT max(c.published_at) FROM chapter c JOIN edition e ON e.id=c.edition_id WHERE e.story_id=s.id AND e.deleted_at IS NULL AND c.deleted_at IS NULL AND c.status='published' AND c.available_at<=clock_timestamp() AND NOT c.is_premium) DESC NULLS LAST,s.id DESC`
          : sql`s.updated_at DESC,s.id DESC`
  const [rows, count] = await Promise.all([
    rawReaderRows(
      sql`SELECT ${storyProjection} FROM story s WHERE ${where} ORDER BY ${sort} LIMIT ${q.limit + 1} OFFSET ${(q.page - 1) * q.limit}`
    ),
    rawReaderRows(
      sql`SELECT count(*)::int total FROM story s WHERE ${where}`
    ),
  ])
  return {
    items: await rawFilterReaderPolicy(rows.slice(0, q.limit)),
    total: Number(count[0].total),
    page: q.page,
    totalPages: Math.max(1, Math.ceil(Number(count[0].total) / q.limit)),
    hasMore: rows.length > q.limit,
  }
}

export async function rawGetReaderStory(
  actor: ReaderActor | null,
  id: string,
  preview = false
) {
  const adult = await hasReaderPreferenceByUserIdWithMatureAccess(actor?.id)
  if (preview) {
    if (!actor) rawReaderError(401, "unauthorized")
    await rawCheckReaderEditor(actor, id)
  }
  const [s] = await rawReaderRows(
    sql`SELECT ${storyProjection} FROM story s WHERE s.id=${id}::uuid AND ${preview ? sql`s.deleted_at IS NULL` : sql`${rawReaderPublicSql()} AND ${adult ? sql`true` : sql`s.rating IN ('everyone','teen')`}`}`
  )
  if (!s || (!preview && !(await rawFilterReaderPolicy([s])).length))
    rawReaderError(404, "story_not_found")
  const editions = await rawReaderRows(
    sql`SELECT e.id,e.slug,e.story_id AS "storyId",e.title,e.language_code AS "languageCode",e.type,e.is_primary AS "isPrimary",e.translation_group_id AS "groupId" FROM edition e WHERE e.story_id=${id}::uuid AND e.deleted_at IS NULL AND ${preview ? sql`true` : sql`EXISTS(SELECT 1 FROM chapter pc WHERE pc.edition_id=e.id AND pc.status='published' AND pc.deleted_at IS NULL AND pc.available_at<=clock_timestamp() AND NOT pc.is_premium)`} ORDER BY e.is_primary DESC,e.created_at,e.id`
  )
  return {
    publication: s,
    editions,
    ...(preview && actor
      ? { permissions: { manage: actor.isAdmin || s.ownerId === actor.id } }
      : {}),
  }
}

export async function rawReaderReferences(
  actor: ReaderActor | null,
  storyId: string,
  kind: "character" | "glossary",
  page = 1
) {
  await rawGetReaderStory(actor, storyId)
  return {
    data: await rawReaderRows(
      kind === "character"
        ? sql`SELECT n.id,n.slug,n.name,n.description,n.first_appearance_chapter_id AS "spoilerChapterId" FROM novel_character n WHERE n.story_id=${storyId}::uuid AND (n.first_appearance_chapter_id IS NULL OR EXISTS(SELECT 1 FROM chapter c WHERE c.id=n.first_appearance_chapter_id AND c.status='published' AND c.deleted_at IS NULL AND c.available_at<=clock_timestamp() AND NOT c.is_premium)) ORDER BY n.name,n.id LIMIT 50 OFFSET ${(page - 1) * 50}`
        : sql`SELECT n.id,n.term AS name,n.definition AS description,n.spoiler_chapter_id AS "spoilerChapterId" FROM novel_glossary_entry n WHERE n.story_id=${storyId}::uuid AND (n.spoiler_chapter_id IS NULL OR EXISTS(SELECT 1 FROM chapter c WHERE c.id=n.spoiler_chapter_id AND c.status='published' AND c.deleted_at IS NULL AND c.available_at<=clock_timestamp() AND NOT c.is_premium)) ORDER BY n.term,n.id LIMIT 50 OFFSET ${(page - 1) * 50}`
    ),
  }
}

export async function rawCreateReaderStory(
  actor: ReaderActor,
  input: z.infer<typeof storyInput>
) {
  await rawAssertReaderWriteAllowed(actor)
  const v = storyInput.parse(input)
  return getDatabase().transaction(async (tx) => {
    await rawLockReaderActor(actor, tx)
    const [rate] = await rawReaderRows(
      sql`SELECT count(*)::int n FROM story WHERE owner_user_id=${actor.id}::uuid AND created_at>clock_timestamp()-interval '1 hour'`,
      tx
    )
    if (Number(rate.n) >= 20) rawReaderError(429, "publishing_rate_limited")
    const [s] = await rawReaderRows(
      sql`INSERT INTO story(owner_user_id,slug,title,description,type,status,rating,direction,original_language_code,release_year,rights_status,rights_statement,source_url) VALUES(${actor.id}::uuid,${v.slug},${v.title},${v.description},${v.type},${v.status},${v.rating},${v.direction},${v.language},${v.releaseYear ?? null},${v.rightsStatus},${v.rightsStatement},${v.sourceUrl || null}) RETURNING id,version`,
      tx
    )
    const [existingAuthor] = await rawReaderRows(
      sql`SELECT id FROM contributor WHERE owner_user_id=${actor.id}::uuid AND kind='person' AND deleted_at IS NULL ORDER BY created_at,id LIMIT 1`,
      tx
    )
    let authorId = existingAuthor?.id
    if (!authorId) {
      const [author] = await rawReaderRows(
        sql`INSERT INTO contributor(owner_user_id,kind,slug,name) SELECT id,'person',${"author-" + actor.id},name FROM "user" WHERE id=${actor.id}::uuid RETURNING id`,
        tx
      )
      authorId = author.id
    }
    await tx.execute(
      sql`INSERT INTO story_contributor(story_id,contributor_id,role) VALUES(${s.id}::uuid,${authorId}::uuid,'author') ON CONFLICT DO NOTHING`
    )
    for (const id of v.genreIds)
      await tx.execute(
        sql`INSERT INTO story_genre(story_id,genre_id) VALUES(${s.id}::uuid,${id}::uuid) ON CONFLICT DO NOTHING`
      )
    for (const id of v.tagIds)
      await tx.execute(
        sql`INSERT INTO story_tag(story_id,tag_id) VALUES(${s.id}::uuid,${id}::uuid) ON CONFLICT DO NOTHING`
      )
    for (const id of v.contributorIds)
      await tx.execute(
        sql`INSERT INTO story_contributor(story_id,contributor_id,role) VALUES(${s.id}::uuid,${id}::uuid,'author') ON CONFLICT DO NOTHING`
      )
    await rawAppendReaderEvent(
      tx,
      "story",
      String(s.id),
      1,
      "story.updated",
      actor.id
    )
    return s
  })
}

export async function rawUpdateReaderStory(
  actor: ReaderActor,
  id: string,
  input: z.infer<typeof storyUpdate>
) {
  await rawAssertReaderWriteAllowed(actor)
  const v = storyUpdate.parse(input)
  if (v.coverAssetId)
    await rawInspectReaderAssets([v.coverAssetId], actor.subject)
  return getDatabase().transaction(async (tx) => {
    await rawLockReaderActor(actor, tx)
    const s = await rawCheckReaderOwner(actor, id, tx)
    const [updated] = await rawReaderRows(
      sql`UPDATE story SET slug=${v.slug ?? s.slug},type=${v.type ?? s.type},direction=${v.direction ?? s.direction},original_language_code=${v.language ?? s.original_language_code},release_year=${v.releaseYear ?? s.release_year},title=${v.title ?? s.title},description=${v.description ?? s.description},status=${v.status ?? s.status},rating=${v.rating ?? s.rating},rights_status=${v.rightsStatus ?? s.rights_status},rights_statement=${v.rightsStatement ?? s.rights_statement},source_url=${v.sourceUrl === undefined ? s.source_url : v.sourceUrl || null},cover_asset_id=${v.coverAssetId === undefined ? s.cover_asset_id : v.coverAssetId}::uuid,publishing_state=CASE WHEN publishing_state='published' THEN 'draft' ELSE publishing_state END,version=version+1,updated_at=clock_timestamp() WHERE id=${id}::uuid AND version=${v.version} RETURNING id,version`,
      tx
    )
    if (!updated) rawReaderError(409, "story_version_conflict")
    for (const [items, table, column] of [
      [v.genreIds, "story_genre", "genre_id"],
      [v.tagIds, "story_tag", "tag_id"],
    ] as const) {
      if (items !== undefined) {
        await tx.execute(
          sql`DELETE FROM ${sql.identifier(table)} WHERE story_id=${id}::uuid`
        )
        for (const ref of items)
          await tx.execute(
            sql`INSERT INTO ${sql.identifier(table)}(story_id,${sql.identifier(column)}) VALUES(${id}::uuid,${ref}::uuid) ON CONFLICT DO NOTHING`
          )
      }
    }
    if (v.contributorIds !== undefined) {
      await tx.execute(
        sql`DELETE FROM story_contributor WHERE story_id=${id}::uuid AND role='author'`
      )
      for (const contributorId of v.contributorIds)
        await tx.execute(
          sql`INSERT INTO story_contributor(story_id,contributor_id,role) VALUES(${id}::uuid,${contributorId}::uuid,'author') ON CONFLICT DO NOTHING`
        )
    }
    await rawAppendReaderEvent(
      tx,
      "story",
      id,
      Number(updated.version),
      "story.updated",
      actor.id
    )
    return updated
  })
}

export async function rawPublishReaderStory(
  actor: ReaderActor,
  id: string,
  input: z.infer<typeof publicationAction>
) {
  await rawAssertReaderWriteAllowed(actor)
  const v = publicationAction.parse(input)
  if (!["publish", "hide", "remove"].includes(v.action))
    rawReaderError(400, "unsupported_story_action")
  return getDatabase().transaction(async (tx) => {
    await rawLockReaderActor(actor, tx)
    const s = await rawCheckReaderOwner(actor, id, tx)
    if (v.action === "publish") {
      if (
        s.rights_status === "unknown" ||
        !String(s.rights_statement).trim() ||
        s.status === "draft"
      )
        rawReaderError(409, "rights_and_series_status_required")
      if (s.rights_status !== "owned" && (!s.source_url || !actor.isAdmin))
        rawReaderError(403, "licensed_content_review_required")
    }
    const [row] = await rawReaderRows(
      sql`UPDATE story SET publishing_state=${v.action === "publish" ? "published" : v.action === "hide" ? "hidden" : "removed"},published_at=CASE WHEN ${v.action === "publish"} THEN clock_timestamp() ELSE published_at END,version=version+1,updated_at=clock_timestamp() WHERE id=${id}::uuid AND version=${v.version} RETURNING id,version`,
      tx
    )
    if (!row) rawReaderError(409, "story_version_conflict")
    await rawAppendReaderEvent(
      tx,
      "story",
      id,
      Number(row.version),
      "story.updated",
      actor.id
    )
    return row
  })
}

export async function rawTouchReaderMetadata(
  tx: ReaderTransaction,
  actor: ReaderActor,
  storyId: string,
  version: number
) {
  const [s] = await rawReaderRows(
    sql`UPDATE story SET version=version+1,publishing_state=CASE WHEN publishing_state='published' THEN 'draft' ELSE publishing_state END,updated_at=clock_timestamp() WHERE id=${storyId}::uuid AND version=${version} RETURNING version`,
    tx
  )
  if (!s) rawReaderError(409, "story_version_conflict")
  await rawAppendReaderEvent(
    tx,
    "story",
    storyId,
    Number(s.version),
    "story.updated",
    actor.id
  )
  return s
}

export async function rawListReaderStudio(actor: ReaderActor, page = 1) {
  return {
    data: await rawReaderRows(
      sql`SELECT DISTINCT s.id,s.title,s.slug,s.version,s.publishing_state AS "publishingState",s.rights_status AS "rightsStatus",s.owner_user_id AS "ownerId" FROM story s WHERE s.deleted_at IS NULL AND (s.owner_user_id=${actor.id}::uuid OR ${actor.isAdmin} OR EXISTS(SELECT 1 FROM reader_editor r WHERE r.story_id=s.id AND (r.user_id=${actor.id}::uuid OR EXISTS(SELECT 1 FROM reader_group_member m WHERE m.group_id=r.group_id AND m.user_id=${actor.id}::uuid)))) ORDER BY s.title,s.id LIMIT 40 OFFSET ${(page - 1) * 40}`
    ),
  }
}

export async function rawCreateReaderReference(
  actor: ReaderActor,
  storyId: string,
  input: z.infer<typeof referenceInput>
) {
  const v = referenceInput.parse(input)
  await rawAssertReaderWriteAllowed(actor)
  await rawCheckReaderEditor(actor, storyId, v.language)
  if (v.spoilerChapterId) {
    const [c] = await rawReaderRows(
      sql`SELECT 1 FROM chapter c JOIN edition e ON e.id=c.edition_id WHERE c.id=${v.spoilerChapterId}::uuid AND e.story_id=${storyId}::uuid`
    )
    if (!c) rawReaderError(400, "spoiler_story_mismatch")
  }
  const [row] = await rawReaderRows(
    v.kind === "character"
      ? sql`INSERT INTO novel_character(story_id,slug,name,description,first_appearance_chapter_id) VALUES(${storyId}::uuid,${v.slug ?? crypto.randomUUID()},${v.name},${v.description},${v.spoilerChapterId}::uuid) RETURNING id`
      : sql`INSERT INTO novel_glossary_entry(story_id,term,normalized_term,language_code,definition,spoiler_chapter_id) VALUES(${storyId}::uuid,${v.name},${v.name.toLowerCase()},${v.language},${v.description},${v.spoilerChapterId}::uuid) RETURNING id`
  )
  return row
}

export async function rawRequireStoryById(
  id: string,
  tx: Pick<Database, "execute"> | ReaderTransaction = getDatabase()
) {
  const [s] = await rawReaderRows(
    sql`SELECT * FROM story WHERE id=${id}::uuid AND deleted_at IS NULL`,
    tx
  )
  if (!s) rawReaderError(404, "story_not_found")
  return s
}
