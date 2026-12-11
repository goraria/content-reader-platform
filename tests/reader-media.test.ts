import { beforeEach, expect, it, vi } from "vitest"
import { readFileSync } from "node:fs"
const f = vi.hoisted(() => ({
  request: vi.fn(),
  chapter: vi.fn(),
  story: vi.fn(),
  rows: vi.fn(),
}))
vi.mock("@/services/reader-platform", () => ({
  rawReaderPlatformRequest: f.request,
}))
vi.mock("@/models/chapter", () => ({
  rawCheckReaderChapterAccess: f.chapter,
  rawGetReaderPageAsset: async () => (await f.rows())[0],
}))
vi.mock("@/models/story", () => ({
  rawGetReaderStory: f.story,
  rawGetReaderCoverAsset: async () => (await f.rows())[0],
}))
vi.mock("@/models/index", async (original) => ({
  ...(await original<typeof import("@/models/index")>()),
  rawReaderRows: f.rows,
}))
import {
  rawInspectReaderAssets,
  rawCreateReaderUpload,
  rawCompleteReaderUpload,
  rawReaderPageUrl,
} from "@/services/reader-media"
beforeEach(() => {
  vi.clearAllMocks()
  f.chapter.mockResolvedValue({})
  f.rows.mockResolvedValue([{ chapter_id: "chapter", media_asset_id: "asset" }])
})
it("requires exact ready asset metadata and never accepts browser object URLs", async () => {
  const id = crypto.randomUUID()
  f.request.mockResolvedValue({
    data: [{ id, contentType: "image/png", size: 100 }],
  })
  await expect(rawInspectReaderAssets([id], "owner")).resolves.toHaveLength(1)
  expect(f.request).toHaveBeenCalledWith(
    "media",
    "/media/reader/inspect",
    "POST",
    { assetIds: [id], ownerExternalUserId: "owner" }
  )
  await expect(rawInspectReaderAssets([id, id])).rejects.toMatchObject({
    status: 400,
  })
  f.request.mockResolvedValue({ data: [] })
  await expect(rawInspectReaderAssets([id])).rejects.toMatchObject({ status: 400 })
})
it("pins upload privacy and verifies the stored application binding on complete/abort", async () => {
  await rawCreateReaderUpload(
    {
      bucket: crypto.randomUUID(),
      filename: "chapter.png",
      contentType: "image/png",
      size: 100,
    },
    "user-token"
  )
  expect(f.request.mock.calls[0][3]).toMatchObject({
    visibility: "private",
    resourceType: "reader-content",
    metadata: {},
    multipart: false,
  })
  f.request.mockResolvedValue({
    asset: { application: "task", resourceType: "reader-content" },
  })
  await expect(rawCompleteReaderUpload("id", "user-token")).rejects.toMatchObject({
    status: 403,
  })
  f.request.mockResolvedValue({
    asset: { application: "reader", resourceType: "reader-content" },
  })
  await rawCompleteReaderUpload("id", "user-token", true)
  const [, path, method] = f.request.mock.calls.at(-1)!
  const contracts = JSON.parse(
    readFileSync(
      new URL(
        "../../media-storage/tests/fixtures/route-contract.json",
        import.meta.url
      ),
      "utf8"
    )
  ) as string[]
  expect(contracts).toContain(
    method + " " + String(path).replace("/id", "/:id")
  )
  expect(f.request).toHaveBeenLastCalledWith(
    "media",
    "/media/upload/id",
    "DELETE",
    {},
    "user-token"
  )
})
it("rechecks current chapter ACL before signing each page and fails closed on takedowns", async () => {
  f.request.mockResolvedValue({ url: "https://signed.test/a", expiresIn: 60 })
  await rawReaderPageUrl(null, "page-id")
  expect(f.chapter).toHaveBeenCalledWith(null, "chapter", false)
  expect(f.request).toHaveBeenLastCalledWith(
    "media",
    "/media/reader/asset-url",
    "POST",
    { assetId: "asset" }
  )
  f.request.mockClear()
  f.chapter.mockRejectedValue(new Error("removed"))
  await expect(rawReaderPageUrl(null, "page-id")).rejects.toThrow("removed")
  expect(f.request).not.toHaveBeenCalled()
})
