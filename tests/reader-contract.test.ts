import { expect, it } from "vitest"
import {
  storyInput,
  storyUpdate,
  chapterUpdate,
  readerPageQuery,
  pageAssetInput,
  editorInput,
  progressInput,
  preferenceInput,
  uploadInput,
  grantSchema,
} from "@/schemas/reader"
import { cleanNovelText, formatReaderTimestamp } from "@/utils/reader-formatter"
import { readerDatabaseErrorCode } from "@/utils/reader-errors"
import { readerReadingPercent } from "@/utils/reader-progress"
it("does not apply creation defaults to PATCH requests or clear stored content", () => {
  expect(storyUpdate.parse({ version: 2, title: "Changed" })).toEqual({
    version: 2,
    title: "Changed",
  })
  expect(chapterUpdate.parse({ version: 4, title: "Renamed" })).toEqual({
    version: 4,
    title: "Renamed",
  })
  expect(
    chapterUpdate.parse({ version: 4, text: "", pages: [], volumeId: null })
  ).toEqual({ version: 4, text: "", pages: [], volumeId: null })
})
it("keeps mixed-chapter progress correct across text and illustration anchors", () => {
  expect(readerReadingPercent("mixed", "p-3", 1, 4, 4)).toBe(50)
  expect(readerReadingPercent("mixed", "page-2", 2, 4, 4)).toBe(75)
  expect(readerReadingPercent("mixed", "page-4", 4, 4, 4)).toBe(100)
  expect(readerReadingPercent("text", "bad-legacy-anchor", 1, 4, 0)).toBe(25)
  expect(readerReadingPercent("images", "", 99, 0, 4)).toBe(100)
})
it("rejects client-supplied ownership, publication state and image URLs", () => {
  const story = { title: "Original", slug: "original", type: "novel" }
  for (const field of ["ownerUserId", "publishingState", "version"])
    expect(() => storyInput.parse({ ...story, [field]: "attacker" })).toThrow()
  expect(() =>
    pageAssetInput.parse({
      assetId: crypto.randomUUID(),
      width: 100,
      height: 100,
      url: "https://evil.test/a",
    })
  ).toThrow()
  expect(() =>
    progressInput.parse({
      storyId: crypto.randomUUID(),
      version: 0,
      userId: crypto.randomUUID(),
    })
  ).toThrow()
})
it("normalizes empty select controls while bounding pagination and rejecting fake connectors", () => {
  expect(
    readerPageQuery.parse({
      type: "",
      status: "",
      rating: "",
      language: "",
      year: "",
    })
  ).toMatchObject({ page: 1, limit: 24 })
  for (const q of [
    { limit: 101 },
    { page: 0 },
    { page: 1e10 },
    { source: "moetruyen" },
    { q: "x".repeat(201) },
  ])
    expect(() => readerPageQuery.parse(q)).toThrow()
})
it("requires exact-one editor target and rejects escalation fields", () => {
  const input = { role: "editor", language: "vi" }
  for (const target of [
    {},
    { userId: crypto.randomUUID(), groupId: crypto.randomUUID() },
    { userId: crypto.randomUUID(), isAdmin: true },
  ])
    expect(() => editorInput.parse({ ...input, ...target })).toThrow()
  expect(
    editorInput.parse({ ...input, userId: crypto.randomUUID() })
  ).toMatchObject(input)
})
it("bounds image pixel/byte budgets and requires account-specific age acknowledgement", () => {
  expect(() =>
    pageAssetInput.parse({
      assetId: crypto.randomUUID(),
      width: 30000,
      height: 100000,
    })
  ).toThrow()
  expect(() =>
    uploadInput.parse({
      bucket: crypto.randomUUID(),
      filename: "payload.svg",
      contentType: "image/svg+xml",
      size: 100,
    })
  ).toThrow()
  expect(() =>
    uploadInput.parse({
      bucket: crypto.randomUUID(),
      filename: "big.png",
      contentType: "image/png",
      size: 21 * 1024 * 1024,
    })
  ).toThrow()
  expect(() =>
    preferenceInput.parse({ version: 0, showMature: true })
  ).toThrow()
  expect(
    preferenceInput.parse({
      version: 0,
      showMature: true,
      adultConfirmed: true,
    }).showMature
  ).toBe(true)
})
it("accepts only bounded bearer grants and integer progress positions", () => {
  expect(() =>
    grantSchema.parse({
      access_token: "t",
      token_type: "Bearer",
      expires_in: 601,
    })
  ).toThrow()
  expect(() =>
    progressInput.parse({
      storyId: crypto.randomUUID(),
      version: 0,
      pageNumber: 401,
    })
  ).toThrow()
  expect(() =>
    progressInput.parse({
      storyId: crypto.randomUUID(),
      version: 0,
      anchor: "<script>",
    })
  ).toThrow()
})
it("preserves literal novel text without executing HTML and formats PostgreSQL timezones", () => {
  expect(cleanNovelText("A\r\n\u0000B")).toBe("A\nB")
  expect(cleanNovelText("<script>alert(1)</script>")).toBe(
    "<script>alert(1)</script>"
  )
  expect(formatReaderTimestamp("2026-10-29 03:00:00+00")).toBe(
    "2026-10-29T03:00:00.000Z"
  )
})
it("unwraps database errors without leaking query or connection details", () => {
  expect(
    readerDatabaseErrorCode({ cause: { code: "23505", query: "private" } })
  ).toBe("23505")
  expect(readerDatabaseErrorCode(new Error("opaque"))).toBe("")
})
