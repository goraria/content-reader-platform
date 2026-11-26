import { beforeEach, afterEach, expect, it, vi } from "vitest"
vi.mock("@/hooks/use-auth", () => ({ useAuth: vi.fn() }))
vi.mock("@/queries/reader", () => ({
  readerMutation: vi.fn(),
  readerRequest: vi.fn(),
  useReaderQuery: vi.fn(),
}))
import {
  guestReaderEntries,
  saveGuestReader,
  guestReaderKey,
} from "@/hooks/use-reader-library"
const storage = new Map<string, string>()
beforeEach(() => {
  storage.clear()
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v),
  })
  vi.stubGlobal("window", new EventTarget())
})
afterEach(() => vi.unstubAllGlobals())
it("never reads legacy unscoped account data as guest data", () => {
  storage.set(
    "gorth.reader.library",
    JSON.stringify([
      { id: crypto.randomUUID(), source: "gorth", category: "reading" },
    ])
  )
  storage.set(
    "gorth.reader.history",
    JSON.stringify([{ id: crypto.randomUUID() }])
  )
  expect(guestReaderEntries()).toEqual([])
})
it("rejects corrupt, legacy and unsupported-source guest records", () => {
  for (const value of [
    "not-json",
    JSON.stringify([{ id: "mock-1", source: "moetruyen" }]),
    JSON.stringify(Array(501).fill({})),
  ]) {
    storage.set(guestReaderKey, value)
    expect(guestReaderEntries()).toEqual([])
  }
})
it("updates an existing guest position without duplicating entries or losing library membership", () => {
  const id = crypto.randomUUID(),
    chapter = crypto.randomUUID(),
    updatedAt = new Date().toISOString()
  saveGuestReader({
    id,
    chapter,
    source: "gorth",
    category: "reading",
    inLibrary: true,
    pageNumber: 1,
    updatedAt,
  })
  saveGuestReader({
    id,
    source: "gorth",
    category: "reading",
    inLibrary: true,
    pageNumber: 2,
    updatedAt,
  })
  expect(guestReaderEntries()).toHaveLength(1)
  expect(guestReaderEntries()[0]).toMatchObject({
    id,
    chapter,
    pageNumber: 2,
    inLibrary: true,
  })
  expect(storage.has("gorth.reader.library")).toBe(false)
})
