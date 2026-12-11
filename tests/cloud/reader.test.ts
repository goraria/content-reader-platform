import { beforeAll, afterAll, beforeEach, expect, it, vi } from "vitest"
import { sql } from "drizzle-orm"
const f = vi.hoisted(() => ({ platform: vi.fn(), assets: vi.fn() }))
vi.mock("@/services/reader-platform", () => ({
  rawReaderPlatformRequest: f.platform,
}))
vi.mock("@/services/reader-media", async (original) => ({
  ...(await original<typeof import("@/services/reader-media")>()),
  rawInspectReaderAssets: f.assets,
}))
import { getDatabase } from "@/database"
import { rawCheckReaderEditor, type ReaderActor } from "@/models/index"
import { fixtureReaderRows as rawReaderRows } from "./sql-fixture"
import { rawCreateReaderStory, rawPublishReaderStory, rawUpdateReaderStory, rawCreateReaderReference } from "@/models/story"
import { rawCreateReaderEdition, rawUpdateReaderEdition } from "@/models/edition"
import { rawCreateReaderVolume, rawUpdateReaderVolume, rawListReaderVolumes } from "@/models/volume"
import { rawListReaderEditors, rawManageReaderEditor } from "@/models/reader-editor"
import { rawCreateReaderChapter, rawUpdateReaderChapter, rawTransitionReaderChapter } from "@/models/chapter"
import { rawListReaderRevisions } from "@/models/novel-chapter-revision"
import { rawGetReaderStory, rawListReaderCatalog, rawReaderReferences } from "@/models/story"
import { rawGetReaderChapter, rawListReaderChapters } from "@/models/chapter"
import { rawSaveReaderProgress, rawGetReaderProgress, rawImportReaderGuest, rawListReaderLibrary } from "@/models/reading-progress"
import { rawGetReaderPreference, rawSaveReaderPreference } from "@/models/reader-preference"
import {
  rawCreateReaderGroup,
  rawManageReaderGroupMember,
} from "@/models/reader-group-member"
import {
  rawDispatchReaderEvents,
  rawPublishReaderScheduled,
} from "@/models/reader-outbox"
import {
  storyInput,
  editionInput,
  chapterInput,
  publicationAction,
  preferenceInput,
} from "@/schemas/reader"
const prefix = "reader-cloud-" + crypto.randomUUID(),
  actors: ReaderActor[] = Array.from({ length: 6 }, (_, n) => ({
    id: crypto.randomUUID(),
    subject: prefix + "-" + n,
    isAdmin: false,
  })),
  stories: string[] = [],
  groups: string[] = []
const authMetadata = sql`SELECT table_name,column_name,data_type,is_nullable,column_default FROM information_schema.columns WHERE table_schema='public' AND table_name IN('user','session','account','verification','proof','revocation','rate_limit') ORDER BY table_name,ordinal_position`
let authBefore: unknown
beforeAll(async () => {
  authBefore = await rawReaderRows(authMetadata)
  for (const [n, a] of actors.entries())
    await getDatabase().execute(
      sql`INSERT INTO "user"(id,external_user_id,email,name,username) VALUES(${a.id}::uuid,${a.subject},${a.subject + "@example.invalid"},${"Reader cloud " + n},${"reader_cloud_" + a.id.replaceAll("-", "").slice(0, 20)})`
    )
})
beforeEach(() => {
  f.platform.mockReset()
  f.platform.mockResolvedValue({
    removedResourceIds: [],
    restrictedSubjects: [],
  })
  f.assets.mockReset().mockResolvedValue([])
})
afterAll(async () => {
  try {
    for (const a of actors)
      await getDatabase().execute(
        sql`DELETE FROM reader_outbox WHERE actor_id=${a.id}::uuid`
      )
    for (const id of stories)
      await getDatabase().execute(sql`DELETE FROM story WHERE id=${id}::uuid`)
    for (const id of groups)
      await getDatabase().execute(
        sql`DELETE FROM contributor WHERE id=${id}::uuid`
      )
    for (const a of actors)
      await getDatabase().execute(
        sql`DELETE FROM contributor WHERE owner_user_id=${a.id}::uuid`
      )
    for (const a of actors)
      await getDatabase().execute(
        sql`DELETE FROM "user" WHERE id=${a.id}::uuid`
      )
    expect(await rawReaderRows(authMetadata)).toEqual(authBefore)
  } finally {
    await getDatabase().$client.end()
  }
})
async function story(n = 0, extra: Record<string, unknown> = {}) {
  const a = actors[n],
    s = await rawCreateReaderStory(
      a,
      storyInput.parse({
        title: prefix + " " + crypto.randomUUID(),
        slug: "cloud-" + crypto.randomUUID(),
        type: "novel",
        rightsStatus: "owned",
        rightsStatement: "Original fixture content created for testing.",
        ...extra,
      })
    )
  stories.push(String(s.id))
  return s
}
async function ready(n = 0, extra: Record<string, unknown> = {}) {
  const a = actors[n],
    s = await story(n, extra)
  await rawPublishReaderStory(
    a,
    String(s.id),
    publicationAction.parse({ version: 1, action: "publish" })
  )
  const e = await rawCreateReaderEdition(
    a,
    String(s.id),
    editionInput.parse({
      title: "Vietnamese original",
      slug: "cloud-" + crypto.randomUUID(),
      language: "vi",
    })
  )
  return { s, e, a }
}
async function chapter(n = 0, options: Record<string, unknown> = {}) {
  const { s, e, a } = await ready(n),
    c = await rawCreateReaderChapter(
      a,
      String(e.id),
      chapterInput.parse({
        slug: "chapter-1",
        number: "1",
        sortOrder: 10,
        title: "Chapter",
        contentType: "text",
        text: "An original cloud test paragraph.\n\nA second paragraph.",
        ...options,
      })
    )
  return { s, e, a, c }
}
it("keeps drafts, unknown rights and hidden stories out of public reads", async () => {
  const s = await story(0, { rightsStatus: "unknown" })
  await expect(rawGetReaderStory(null, String(s.id))).rejects.toMatchObject({
    status: 404,
  })
  await expect(
    rawPublishReaderStory(
      actors[0],
      String(s.id),
      publicationAction.parse({ version: 1, action: "publish" })
    )
  ).rejects.toMatchObject({ status: 409 })
  expect(
    (await rawListReaderCatalog(null, { q: prefix })).items.map((v) => v.id)
  ).not.toContain(s.id)
})
it("requires verified local ownership to edit, grant rights or publish", async () => {
  const s = await story(1)
  await expect(
    rawUpdateReaderStory(actors[2], String(s.id), { version: 1, title: "Stolen" })
  ).rejects.toMatchObject({ status: 403 })
  await expect(
    rawManageReaderEditor(actors[2], String(s.id), {
      userId: actors[2].id,
      role: "reviewer",
      language: "*",
      remove: false,
    })
  ).rejects.toMatchObject({ status: 403 })
  await expect(
    rawPublishReaderStory(
      actors[2],
      String(s.id),
      publicationAction.parse({ version: 1, action: "publish" })
    )
  ).rejects.toMatchObject({ status: 403 })
})
it("requires administrative rights review for third-party licensed material", async () => {
  const s = await story(1, {
    rightsStatus: "licensed",
    rightsStatement: "License evidence",
    sourceUrl: "https://example.test/license",
  })
  await expect(
    rawPublishReaderStory(
      actors[1],
      String(s.id),
      publicationAction.parse({ version: 1, action: "publish" })
    )
  ).rejects.toMatchObject({ status: 403 })
})
it("publishes plain text through real story, edition and chapter rows", async () => {
  const { s, c, a } = await chapter(2)
  await expect(rawGetReaderChapter(null, String(c.id))).rejects.toMatchObject({
    status: 404,
  })
  await rawTransitionReaderChapter(
    a,
    String(c.id),
    publicationAction.parse({ version: 1, action: "publish" })
  )
  const data = await rawGetReaderChapter(null, String(c.id))
  expect(data.publication.id).toBe(s.id)
  expect(data.content?.text).toContain("original cloud")
  expect(data.pages).toEqual([])
})
it("enforces exact language grants and cannot promote a translator into reviewer", async () => {
  const { s, e } = await ready(0)
  await rawManageReaderEditor(actors[0], String(s.id), {
    userId: actors[1].id,
    role: "editor",
    language: "vi",
    remove: false,
  })
  await expect(
    rawCheckReaderEditor(actors[1], String(s.id), "en")
  ).rejects.toMatchObject({ status: 403 })
  await expect(
    rawCheckReaderEditor(actors[1], String(s.id), "vi", true)
  ).rejects.toMatchObject({ status: 403 })
  const c = await rawCreateReaderChapter(
    actors[1],
    String(e.id),
    chapterInput.parse({
      slug: "translated",
      number: "1",
      sortOrder: 1,
      contentType: "text",
      text: "Translator draft",
    })
  )
  await rawTransitionReaderChapter(
    actors[1],
    String(c.id),
    publicationAction.parse({ version: 1, action: "submit" })
  )
  await expect(
    rawTransitionReaderChapter(
      actors[1],
      String(c.id),
      publicationAction.parse({ version: 2, action: "publish" })
    )
  ).rejects.toMatchObject({ status: 403 })
  await rawTransitionReaderChapter(
    actors[0],
    String(c.id),
    publicationAction.parse({ version: 2, action: "publish" })
  )
})
it("revokes group-based editing after a member is removed", async () => {
  const { s } = await ready(3),
    g = await rawCreateReaderGroup(actors[3], {
      name: "Cloud translators",
      slug: "group-" + crypto.randomUUID(),
      description: "",
    })
  groups.push(String(g.id))
  await rawManageReaderGroupMember(actors[3], String(g.id), {
    userId: actors[4].id,
    role: "translator",
    remove: false,
  })
  await rawManageReaderEditor(actors[3], String(s.id), {
    groupId: String(g.id),
    role: "editor",
    language: "vi",
    remove: false,
  })
  await expect(
    rawCheckReaderEditor(actors[4], String(s.id), "vi")
  ).resolves.toBeTruthy()
  await rawManageReaderGroupMember(actors[3], String(g.id), {
    userId: actors[4].id,
    role: "translator",
    remove: true,
  })
  await expect(
    rawCheckReaderEditor(actors[4], String(s.id), "vi")
  ).rejects.toMatchObject({ status: 403 })
})
it("rejects a volume from another edition and duplicate chapter numbers", async () => {
  const one = await ready(2),
    two = await ready(3),
    v = await rawCreateReaderVolume(two.a, String(two.e.id), {
      number: "1",
      sortOrder: 1,
      title: "Other",
    })
  const input = chapterInput.parse({
    slug: "first",
    number: "1",
    sortOrder: 1,
    contentType: "text",
    text: "Original",
    volumeId: String(v.id),
  })
  await expect(
    rawCreateReaderChapter(one.a, String(one.e.id), input)
  ).rejects.toMatchObject({ status: 400 })
  await rawCreateReaderChapter(one.a, String(one.e.id), {
    ...input,
    volumeId: null,
  })
  await expect(
    rawCreateReaderChapter(one.a, String(one.e.id), {
      ...input,
      volumeId: null,
      slug: "different",
      sortOrder: 2,
    })
  ).rejects.toBeTruthy()
})
it("uses CAS versions so simultaneous editor writes cannot overwrite each other", async () => {
  const { a, c } = await chapter(4),
    results = await Promise.allSettled([
      rawUpdateReaderChapter(a, String(c.id), { version: 1, text: "One" }),
      rawUpdateReaderChapter(a, String(c.id), { version: 1, text: "Two" }),
    ])
  expect(results.filter((v) => v.status === "fulfilled")).toHaveLength(1)
  expect(results.filter((v) => v.status === "rejected")).toHaveLength(1)
  expect((await rawListReaderRevisions(a, String(c.id))).data).toHaveLength(2)
})
it("restores a stored revision as a new draft version", async () => {
  const { a, c } = await chapter(4)
  await rawUpdateReaderChapter(a, String(c.id), { version: 1, text: "Changed" })
  await rawTransitionReaderChapter(
    a,
    String(c.id),
    publicationAction.parse({ version: 2, action: "restore", revision: 1 })
  )
  const [content] = await rawReaderRows(
    sql`SELECT text FROM chapter_content WHERE chapter_id=${c.id}::uuid`
  )
  expect(content.text).toContain("original cloud")
  const [row] = await rawReaderRows(
    sql`SELECT version,status FROM chapter WHERE id=${c.id}::uuid`
  )
  expect(row).toMatchObject({ version: 3, status: "draft" })
})
it("withdraws published chapter content on edit until reviewed again", async () => {
  const { a, c } = await chapter(5)
  await rawTransitionReaderChapter(
    a,
    String(c.id),
    publicationAction.parse({ version: 1, action: "publish" })
  )
  await rawUpdateReaderChapter(a, String(c.id), {
    version: 2,
    text: "Revised private draft",
  })
  await expect(rawGetReaderChapter(null, String(c.id))).rejects.toMatchObject({
    status: 404,
  })
})
it("requires image pages and verified assets before publishing manga", async () => {
  const { a, c } = await chapter(5, { contentType: "images", text: "" })
  await expect(
    rawTransitionReaderChapter(
      a,
      String(c.id),
      publicationAction.parse({ version: 1, action: "publish" })
    )
  ).rejects.toMatchObject({ status: 409 })
  f.assets.mockRejectedValueOnce(new Error("foreign_asset"))
  await expect(
    rawUpdateReaderChapter(a, String(c.id), {
      version: 1,
      pages: [
        { assetId: crypto.randomUUID(), width: 100, height: 100, alt: "" },
      ],
    })
  ).rejects.toThrow("foreign_asset")
})
it("returns actual ordered page bindings without allowing browser image URLs", async () => {
  const { a, c } = await chapter(5, {
    contentType: "images",
    text: "",
    pages: [
      { assetId: crypto.randomUUID(), width: 600, height: 900, alt: "One" },
      { assetId: crypto.randomUUID(), width: 600, height: 900, alt: "Two" },
    ],
  })
  await rawTransitionReaderChapter(
    a,
    String(c.id),
    publicationAction.parse({ version: 1, action: "publish" })
  )
  const data = await rawGetReaderChapter(null, String(c.id))
  expect(data.pages.map((p) => p.pageNumber)).toEqual([1, 2])
  expect(
    data.pages.every((p) => String(p.url).startsWith("/internal/reader/page/"))
  ).toBe(true)
})
it("returns neighboring chapters across non-contiguous sort orders", async () => {
  const { a, c, e } = await chapter(0)
  await rawTransitionReaderChapter(
    a,
    String(c.id),
    publicationAction.parse({ version: 1, action: "publish" })
  )
  const later = await rawCreateReaderChapter(
    a,
    String(e.id),
    chapterInput.parse({
      slug: "later",
      number: "9",
      sortOrder: 90,
      contentType: "text",
      text: "Later",
    })
  )
  await rawTransitionReaderChapter(
    a,
    String(later.id),
    publicationAction.parse({ version: 1, action: "publish" })
  )
  expect(
    (await rawGetReaderChapter(null, String(c.id))).neighbors.find(
      (n) => n.direction === "next"
    )?.id
  ).toBe(later.id)
})
it("does not expose future schedules, hidden or premium chapters", async () => {
  const { a, c, e } = await chapter(1)
  await rawTransitionReaderChapter(
    a,
    String(c.id),
    publicationAction.parse({
      version: 1,
      action: "schedule",
      availableAt: new Date(Date.now() + 3600000).toISOString(),
    })
  )
  await expect(rawGetReaderChapter(null, String(c.id))).rejects.toMatchObject({
    status: 404,
  })
  await getDatabase().execute(
    sql`UPDATE chapter SET status='published',available_at=clock_timestamp(),is_premium=true WHERE id=${c.id}::uuid`
  )
  await expect(rawGetReaderChapter(null, String(c.id))).rejects.toMatchObject({
    status: 403,
  })
  expect((await rawListReaderChapters(null, String(e.id))).data).toEqual([])
})
it("isolates library and progress by user and rejects stale device writes", async () => {
  const { a, c, s } = await chapter(2)
  await rawTransitionReaderChapter(
    a,
    String(c.id),
    publicationAction.parse({ version: 1, action: "publish" })
  )
  const input = {
    storyId: String(s.id),
    chapterId: String(c.id),
    version: 0,
    inLibrary: true,
    status: "reading" as const,
    anchor: "p-1",
    progressPercent: 50,
  }
  await rawSaveReaderProgress(actors[0], input)
  expect(await rawGetReaderProgress(actors[1], String(s.id))).toBe(null)
  await expect(rawSaveReaderProgress(actors[0], input)).rejects.toMatchObject({
    status: 409,
  })
  expect((await rawListReaderLibrary(actors[0])).data.map((v) => v.id)).toContain(
    s.id
  )
  expect(
    (await rawListReaderLibrary(actors[1])).data.map((v) => v.id)
  ).not.toContain(s.id)
})
it("rejects progress whose chapter belongs to another story", async () => {
  const { a, c } = await chapter(3),
    s = await story(4)
  await rawPublishReaderStory(
    actors[4],
    String(s.id),
    publicationAction.parse({ version: 1, action: "publish" })
  )
  await rawTransitionReaderChapter(
    a,
    String(c.id),
    publicationAction.parse({ version: 1, action: "publish" })
  )
  await expect(
    rawSaveReaderProgress(actors[0], {
      storyId: String(s.id),
      chapterId: String(c.id),
      version: 0,
    })
  ).rejects.toMatchObject({ status: 400 })
})
it("requires per-account age acknowledgement and persists preferences with a version", async () => {
  const { s } = await ready(4, { rating: "adult" })
  await expect(rawGetReaderStory(null, String(s.id))).rejects.toMatchObject({
    status: 404,
  })
  await expect(rawGetReaderStory(actors[1], String(s.id))).rejects.toMatchObject({
    status: 404,
  })
  const defaults = preferenceInput.parse({
    version: 0,
    showMature: true,
    adultConfirmed: true,
  })
  await rawSaveReaderPreference(actors[1], defaults)
  expect((await rawGetReaderPreference(actors[1])).version).toBe(1)
  await expect(rawSaveReaderPreference(actors[1], defaults)).rejects.toMatchObject(
    { status: 409 }
  )
  await expect(rawGetReaderStory(actors[1], String(s.id))).resolves.toBeTruthy()
  await expect(rawGetReaderStory(actors[2], String(s.id))).rejects.toMatchObject({
    status: 404,
  })
})
it("imports guest data explicitly and preserves existing server progress", async () => {
  const { a, c, s } = await chapter(3)
  await rawTransitionReaderChapter(
    a,
    String(c.id),
    publicationAction.parse({ version: 1, action: "publish" })
  )
  await rawSaveReaderProgress(actors[2], {
    storyId: String(s.id),
    version: 0,
    status: "completed",
    inLibrary: true,
  })
  const r = await rawImportReaderGuest(actors[2], {
    entries: [
      {
        storyId: String(s.id),
        chapterId: String(c.id),
        status: "reading",
        inLibrary: true,
      },
    ],
  })
  expect(r).toEqual({ imported: 0, skipped: 1 })
  expect((await rawGetReaderProgress(actors[2], String(s.id)))?.status).toBe(
    "completed"
  )
})
it("filters takedown decisions and refuses writes from restricted authors", async () => {
  const { s } = await ready(0)
  f.platform.mockResolvedValueOnce({
    removedResourceIds: [s.id],
    restrictedSubjects: [],
  })
  await expect(rawGetReaderStory(null, String(s.id))).rejects.toMatchObject({
    status: 404,
  })
  f.platform.mockResolvedValueOnce({
    removedResourceIds: [],
    restrictedSubjects: [actors[0].subject],
  })
  await expect(story(0)).rejects.toMatchObject({ status: 403 })
})
it("paginates catalog deterministically and does not read source fixtures", async () => {
  const one = await rawListReaderCatalog(null, { q: prefix, limit: 2, page: 1 }),
    two = await rawListReaderCatalog(null, { q: prefix, limit: 2, page: 2 })
  expect(one.items).toHaveLength(2)
  expect(two.items).toHaveLength(2)
  expect(one.items.some((a) => two.items.some((b) => a.id === b.id))).toBe(
    false
  )
  expect(one.total).toBe(two.total)
})
it("keeps platform delivery durable, retries and checkpoints each destination", async () => {
  const { s } = await ready(1)
  f.platform.mockRejectedValue(new Error("offline"))
  await rawDispatchReaderEvents([String(s.id)])
  const [failed] = await rawReaderRows(
    sql`SELECT status FROM reader_outbox WHERE resource_id=${s.id}::uuid ORDER BY revision LIMIT 1`
  )
  expect(failed.status).toBe("failed")
  await getDatabase().execute(
    sql`UPDATE reader_outbox SET available_at=clock_timestamp() WHERE resource_id=${s.id}::uuid`
  )
  f.platform.mockResolvedValue({ data: [] })
  f.platform.mockClear()
  await rawDispatchReaderEvents([String(s.id)])
  expect(f.platform.mock.calls.map((c) => c[0])).toEqual(["insight"])
  const [checkpoint] = await rawReaderRows(
    sql`SELECT stage,status FROM reader_outbox WHERE resource_id=${s.id}::uuid ORDER BY revision LIMIT 1`
  )
  expect(checkpoint).toMatchObject({ stage: "discovery", status: "pending" })
  f.platform.mockClear()
  await rawDispatchReaderEvents([String(s.id)])
  expect(f.platform.mock.calls.map((c) => c[0])).toEqual(["discovery"])
})
it("preserves omitted fields and author attribution when updating published content", async () => {
  const { a, c, s } = await chapter(0)
  await rawUpdateReaderChapter(a, String(c.id), {
    version: 1,
    title: "Renamed only",
  })
  const [text] = await rawReaderRows(
    sql`SELECT text FROM chapter_content WHERE chapter_id=${c.id}::uuid`
  )
  expect(text.text).toContain("original cloud")
  await rawUpdateReaderStory(a, String(s.id), {
    version: 2,
    title: "Renamed original",
  })
  const preview = await rawGetReaderStory(a, String(s.id), true)
  expect(preview.publication.rightsStatus).toBe("owned")
  expect(preview.publication.rightsStatement).toContain("Original fixture")
  expect(preview.publication.authors).toHaveLength(1)
})
it("binds group grants to the exact translation edition", async () => {
  const { s, a } = await ready(1),
    g = await rawCreateReaderGroup(a, {
      name: "Scoped translation",
      slug: "group-" + crypto.randomUUID(),
      description: "",
    })
  groups.push(String(g.id))
  await rawManageReaderGroupMember(a, String(g.id), {
    userId: actors[2].id,
    role: "translator",
    remove: false,
  })
  await rawManageReaderEditor(a, String(s.id), {
    groupId: String(g.id),
    role: "editor",
    language: "vi",
    remove: false,
  })
  const own = await rawCreateReaderEdition(
    a,
    String(s.id),
    editionInput.parse({
      title: "Translation",
      slug: "edition-" + crypto.randomUUID(),
      language: "vi",
      groupId: g.id,
    })
  )
  const other = await rawCreateReaderEdition(
    a,
    String(s.id),
    editionInput.parse({
      title: "Independent",
      slug: "edition-" + crypto.randomUUID(),
      language: "vi",
    })
  )
  const draft = chapterInput.parse({
    slug: "group-chapter",
    number: "1",
    sortOrder: 1,
    contentType: "text",
    text: "Translation original",
  })
  await expect(
    rawCreateReaderChapter(actors[2], String(own.id), draft)
  ).resolves.toBeTruthy()
  await expect(
    rawCreateReaderChapter(actors[2], String(other.id), draft)
  ).rejects.toMatchObject({ status: 403 })
  const listing = await rawListReaderEditors(a, String(s.id))
  expect(listing.data[0]).toMatchObject({
    groupId: g.id,
    language: "vi",
    role: "editor",
  })
  await expect(
    rawListReaderEditors(actors[2], String(s.id))
  ).rejects.toMatchObject({ status: 403 })
})
it("lists actual volumes with edition-scoped permissions", async () => {
  const { a, e } = await ready(2)
  const v = await rawCreateReaderVolume(a, String(e.id), {
    number: "1",
    sortOrder: 1,
    title: "Actual volume",
  })
  expect((await rawListReaderVolumes(a, String(e.id))).data[0]).toMatchObject({
    id: v.id,
    title: "Actual volume",
  })
  await expect(
    rawListReaderVolumes(actors[3], String(e.id))
  ).rejects.toMatchObject({ status: 403 })
})
it("revalidates media readiness when reviewing an existing chapter draft", async () => {
  const { a, c } = await chapter(3, {
    contentType: "images",
    text: "",
    pages: [
      {
        assetId: crypto.randomUUID(),
        width: 600,
        height: 900,
        alt: "Original",
      },
    ],
  })
  f.assets.mockRejectedValueOnce(new Error("asset_no_longer_ready"))
  await expect(
    rawTransitionReaderChapter(
      a,
      String(c.id),
      publicationAction.parse({ version: 1, action: "publish" })
    )
  ).rejects.toThrow("asset_no_longer_ready")
  const [row] = await rawReaderRows(
    sql`SELECT status,version FROM chapter WHERE id=${c.id}::uuid`
  )
  expect(row).toMatchObject({ status: "draft", version: 1 })
})
it("publishes due reviewed schedules once and records the durable publication event", async () => {
  const { a, c } = await chapter(4)
  await rawTransitionReaderChapter(
    a,
    String(c.id),
    publicationAction.parse({
      version: 1,
      action: "schedule",
      availableAt: new Date(Date.now() + 3600000).toISOString(),
    })
  )
  await getDatabase().execute(
    sql`UPDATE chapter SET available_at=clock_timestamp()-interval '1 minute' WHERE id=${c.id}::uuid`
  )
  const result = await Promise.all([
    rawPublishReaderScheduled([String(c.id)]),
    rawPublishReaderScheduled([String(c.id)]),
  ])
  expect(result.reduce((n, r) => n + r.published, 0)).toBe(1)
  const rows = await rawReaderRows(
    sql`SELECT event_type FROM reader_outbox WHERE resource_id=${c.id}::uuid AND event_type='chapter.published'`
  )
  expect(rows).toHaveLength(1)
  const [r] = await rawReaderRows(
    sql`SELECT status FROM novel_chapter_revision WHERE chapter_id=${c.id}::uuid`
  )
  expect(r.status).toBe("published")
})
it("keeps group managers within their membership management scope", async () => {
  const g = await rawCreateReaderGroup(actors[5], {
    name: "Managed translators",
    slug: "group-" + crypto.randomUUID(),
    description: "",
  })
  groups.push(String(g.id))
  await rawManageReaderGroupMember(actors[5], String(g.id), {
    userId: actors[4].id,
    role: "manager",
    remove: false,
  })
  await rawManageReaderGroupMember(actors[4], String(g.id), {
    userId: actors[3].id,
    role: "translator",
    remove: false,
  })
  await expect(
    rawManageReaderGroupMember(actors[4], String(g.id), {
      userId: actors[3].id,
      role: "manager",
      remove: false,
    })
  ).rejects.toMatchObject({ status: 403 })
  await expect(
    rawManageReaderGroupMember(actors[3], String(g.id), {
      userId: actors[2].id,
      role: "translator",
      remove: false,
    })
  ).rejects.toMatchObject({ status: 403 })
})
it("does not notify subscribers after a current takedown decision", async () => {
  const { a, c } = await chapter(5)
  await rawTransitionReaderChapter(
    a,
    String(c.id),
    publicationAction.parse({ version: 1, action: "publish" })
  )
  await getDatabase().execute(
    sql`UPDATE reader_outbox SET stage='notification' WHERE resource_id=${c.id}::uuid AND event_type='chapter.published'`
  )
  await getDatabase().execute(
    sql`UPDATE reader_outbox SET status='delivered' WHERE resource_id=${c.id}::uuid AND event_type<>'chapter.published'`
  )
  f.platform.mockResolvedValue({
    removedResourceIds: [c.id],
    restrictedSubjects: [],
  })
  f.platform.mockClear()
  await rawDispatchReaderEvents([String(c.id)])
  expect(f.platform.mock.calls.map((call) => call[0])).toEqual([
    "insightPolicy",
  ])
  const [r] = await rawReaderRows(
    sql`SELECT status FROM reader_outbox WHERE resource_id=${c.id}::uuid AND event_type='chapter.published'`
  )
  expect(r.status).toBe("delivered")
})
it("edits edition/volume metadata with root-version protection and owner enforcement", async () => {
  const { a, s, e } = await ready(0),
    v = await rawCreateReaderVolume(a, String(e.id), {
      number: "1",
      sortOrder: 1,
      title: "Original volume",
    })
  await expect(
    rawUpdateReaderEdition(actors[1], String(e.id), {
      version: 2,
      title: "Stolen",
    })
  ).rejects.toMatchObject({ status: 403 })
  await rawUpdateReaderEdition(a, String(e.id), {
    version: 2,
    title: "Revised edition",
  })
  await expect(
    rawUpdateReaderVolume(a, String(v.id), { version: 2, title: "Stale" })
  ).rejects.toMatchObject({ status: 409 })
  await rawUpdateReaderVolume(a, String(v.id), {
    version: 3,
    title: "Revised volume",
  })
  const result = await rawListReaderVolumes(a, String(e.id))
  expect(result.data[0]).toMatchObject({
    title: "Revised volume",
    number: "1",
    sortOrder: 1,
  })
  await expect(rawGetReaderStory(null, String(s.id))).rejects.toMatchObject({
    status: 404,
  })
  expect(
    (await rawGetReaderStory(a, String(s.id), true)).editions[0]
  ).toMatchObject({ title: "Revised edition", languageCode: "vi" })
})
it("retries notification delivery with the same deduplication key and a content-free payload", async () => {
  const { a, c, s } = await chapter(1)
  await rawTransitionReaderChapter(
    a,
    String(c.id),
    publicationAction.parse({ version: 1, action: "publish" })
  )
  await rawSaveReaderProgress(actors[0], {
    storyId: String(s.id),
    version: 0,
    inLibrary: true,
    status: "reading",
  })
  await getDatabase().execute(
    sql`UPDATE reader_outbox SET stage='notification' WHERE resource_id=${c.id}::uuid AND event_type='chapter.published'`
  )
  await getDatabase().execute(
    sql`UPDATE reader_outbox SET status='delivered' WHERE resource_id=${c.id}::uuid AND event_type<>'chapter.published'`
  )
  f.platform.mockImplementation(async (domain) => {
    if (domain === "notification") throw new Error("provider unavailable")
    return { removedResourceIds: [], restrictedSubjects: [] }
  })
  await rawDispatchReaderEvents([String(c.id)])
  const first = f.platform.mock.calls.find(
    (call) => call[0] === "notification"
  )!
  expect(first[1]).toBe("/notification/event")
  expect(first[3]).toMatchObject({
    recipientExternalUserId: actors[0].subject,
    type: "reader.chapter",
    resourceId: c.id,
    resourceType: "chapter",
    payload: {},
  })
  expect(JSON.stringify(first[3])).not.toContain(
    "original cloud test paragraph"
  )
  await getDatabase().execute(
    sql`UPDATE reader_outbox SET available_at=clock_timestamp() WHERE resource_id=${c.id}::uuid AND event_type='chapter.published'`
  )
  f.platform.mockClear()
  f.platform.mockResolvedValue({
    removedResourceIds: [],
    restrictedSubjects: [],
  })
  await rawDispatchReaderEvents([String(c.id)])
  const retry = f.platform.mock.calls.find(
    (call) => call[0] === "notification"
  )!
  expect(retry[3].deduplicationKey).toBe(first[3].deduplicationKey)
  expect((await rawDispatchReaderEvents([String(c.id)])).claimed).toBe(0)
})
it("stores character and glossary reference content with real story scope", async () => {
  const { s } = await ready(2)
  await rawCreateReaderReference(actors[2], String(s.id), {
    kind: "character",
    name: "An",
    description: "Original character",
    language: "vi",
    spoilerChapterId: null,
  })
  expect(
    (await rawReaderReferences(null, String(s.id), "character")).data[0]
  ).toMatchObject({ name: "An", description: "Original character" })
  await expect(
    rawCreateReaderReference(actors[3], String(s.id), {
      kind: "glossary",
      name: "Secret",
      description: "Wrong author",
      language: "vi",
      spoilerChapterId: null,
    })
  ).rejects.toMatchObject({ status: 403 })
})
