import { beforeEach, expect, it, vi } from "vitest"
const f = vi.hoisted(() => ({
  chapter: vi.fn(),
  story: vi.fn(),
  owner: vi.fn(),
  write: vi.fn(),
  storedChapter: vi.fn(),
  edition: vi.fn(),
}))
vi.mock("@/models/story", () => ({
  rawGetReaderStory: f.story,
}))
vi.mock("@/services/reader-policy", () => ({
  rawAssertReaderWriteAllowed: f.write,
}))
vi.mock("@/models/index", async (original) => ({
  ...(await original<typeof import("@/models/index")>()),
  rawCheckReaderOwner: f.owner,
}))
vi.mock("@/models/chapter", async (original) => ({
  ...(await original<typeof import("@/models/chapter")>()),
  rawCheckReaderChapterAccess: f.chapter,
  rawRequireChapterById: f.storedChapter,
}))
vi.mock("@/models/edition", async (original) => ({
  ...(await original<typeof import("@/models/edition")>()),
  rawRequireEditionById: f.edition,
}))
import { rawReaderAccess } from "@/services/reader-access"
const actor = { id: crypto.randomUUID(), subject: "sso-user", isAdmin: false },
  id = crypto.randomUUID()
beforeEach(() => {
  vi.clearAllMocks()
  f.story.mockResolvedValue({ publication: { id, type: "novel" } })
  f.chapter.mockResolvedValue({})
  f.write.mockResolvedValue(undefined)
  f.owner.mockResolvedValue({})
  f.storedChapter.mockResolvedValue({ edition_id: "edition" })
  f.edition.mockResolvedValue({ story_id: "story" })
})
it("requires the current published record and its actual resource type", async () => {
  await expect(
    rawReaderAccess(actor, {
      resourceId: id,
      resourceType: "manga",
      action: "read",
    })
  ).rejects.toMatchObject({ status: 403 })
  f.chapter.mockRejectedValue(new Error("chapter removed"))
  await expect(
    rawReaderAccess(actor, {
      resourceId: id,
      resourceType: "chapter",
      action: "read",
    })
  ).rejects.toThrow("chapter removed")
})
it("keeps comment grants separate from document ownership and blocks restricted interactors", async () => {
  await expect(
    rawReaderAccess(actor, {
      resourceId: id,
      resourceType: "novel",
      action: "comment",
    })
  ).resolves.toEqual({ allowed: true })
  expect(f.owner).not.toHaveBeenCalled()
  f.write.mockRejectedValue(new Error("suspended"))
  await expect(
    rawReaderAccess(actor, {
      resourceId: id,
      resourceType: "novel",
      action: "comment",
    })
  ).rejects.toThrow("suspended")
})
it("allows the verified source owner to appeal removed content without a moderation callback cycle", async () => {
  f.story.mockRejectedValue(new Error("removed"))
  f.write.mockRejectedValue(new Error("restricted"))
  expect(
    await rawReaderAccess(actor, {
      resourceId: id,
      resourceType: "chapter",
      action: "appeal",
    })
  ).toEqual({ allowed: true })
  expect(f.owner).toHaveBeenCalledWith(actor, "story")
  expect(f.write).not.toHaveBeenCalled()
  expect(f.story).not.toHaveBeenCalled()
  f.owner.mockRejectedValue(new Error("not owner"))
  await expect(
    rawReaderAccess(actor, {
      resourceId: id,
      resourceType: "story",
      action: "appeal",
    })
  ).rejects.toThrow("not owner")
})
