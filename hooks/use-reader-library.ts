"use client"
import { useMemo, useSyncExternalStore } from "react"
import { z } from "@gorth-com/structure/cores/zod"
import { useAuth } from "@/hooks/use-auth"
import {
  readerMutation,
  readerRequest,
  useReaderQuery,
  type ReaderSource,
} from "@/queries/reader"
import type { Publication, ReaderProgress } from "@/utils/reader-types"
export const libraryCategories = [
  "reading",
  "planned",
  "completed",
  "on_hold",
  "dropped",
  "rereading",
] as const
export type LibraryCategory = (typeof libraryCategories)[number]
export const guestReaderKey = "gorth.reader.guest.v1"
const guestEntry = z.object({
  id: z.uuid(),
  source: z.literal("gorth"),
  category: z.enum(libraryCategories),
  chapter: z.uuid().optional(),
  updatedAt: z.string(),
  inLibrary: z.boolean().default(false),
  lastReadAt: z.string().optional(),
  pageNumber: z.number().int().min(0).max(400).optional(),
  anchor: z.string().max(120).optional(),
})
export type ReaderEntry = z.infer<typeof guestEntry> & {
  version?: number
  publication?: Publication
}
function subscribe(notify: () => void) {
  window.addEventListener("storage", notify)
  window.addEventListener("reader:guest-changed", notify)
  return () => {
    window.removeEventListener("storage", notify)
    window.removeEventListener("reader:guest-changed", notify)
  }
}
function snapshot() {
  try {
    return localStorage.getItem(guestReaderKey) ?? "[]"
  } catch {
    return "[]"
  }
}
export function guestReaderEntries() {
  try {
    return z.array(guestEntry).max(500).parse(JSON.parse(snapshot()))
  } catch {
    return []
  }
}
export function saveGuestReader(entry: ReaderEntry) {
  const rows = guestReaderEntries()
  localStorage.setItem(
    guestReaderKey,
    JSON.stringify(
      [
        { ...rows.find((v) => v.id === entry.id), ...entry },
        ...rows.filter((v) => v.id !== entry.id),
      ].slice(0, 500)
    )
  )
  window.dispatchEvent(new Event("reader:guest-changed"))
}
export function useReaderLibrary(
  kind: "library" | "history" = "library",
  page = 1,
  scope?: "device" | "account",
  category?: LibraryCategory
) {
  const auth = useAuth(),
    useAccount = scope !== "device" && auth.authenticated,
    raw = useSyncExternalStore(subscribe, snapshot, () => "[]"),
    guest = useMemo(() => {
      try {
        return z.array(guestEntry).max(500).parse(JSON.parse(raw))
      } catch {
        return []
      }
    }, [raw]),
    q = useReaderQuery<{ data: ReaderEntry[]; hasMore: boolean }>(
      "/reader/me/library",
      { history: kind === "history", page, category },
      useAccount,
      true
    ),
    entries = useAccount
      ? (q.data?.data ?? [])
      : guest.filter(
          (e) =>
            (!category || category === e.category) &&
            (kind === "history" ? e.lastReadAt : e.inLibrary)
        )
  async function save(
    id: string,
    source: ReaderSource,
    category: LibraryCategory = "reading",
    chapter?: string
  ) {
    if (!useAccount) {
      const old = guestReaderEntries().find((e) => e.id === id)
      saveGuestReader({
        ...old,
        id,
        source,
        category,
        chapter: chapter ?? old?.chapter,
        updatedAt: new Date().toISOString(),
        inLibrary: kind === "library" || Boolean(old?.inLibrary),
        ...(kind === "history" ? { lastReadAt: new Date().toISOString() } : {}),
      })
      return true
    }
    const current = await readerRequest<{ data: ReaderProgress | null }>(
      "/reader/me/progress/" + id
    )
    await readerMutation(
      "/reader/me/progress",
      {
        storyId: id,
        status: category,
        ...(kind === "library" ? { inLibrary: true } : {}),
        ...(chapter ? { chapterId: chapter } : {}),
        version: current.data?.version ?? 0,
      },
      "PUT"
    )
    return true
  }
  async function remove(id: string) {
    if (useAccount) {
      await readerMutation(
        "/reader/me/library/" + id + "?history=" + (kind === "history"),
        {},
        "DELETE"
      )
    } else {
      const next = guestReaderEntries().map((e) =>
        e.id === id
          ? {
              ...e,
              ...(kind === "history"
                ? { lastReadAt: undefined, chapter: undefined }
                : { inLibrary: false }),
            }
          : e
      )
      localStorage.setItem(guestReaderKey, JSON.stringify(next))
      window.dispatchEvent(new Event("reader:guest-changed"))
    }
    return true
  }
  async function clear() {
    if (useAccount)
      await readerMutation(
        "/reader/me/library?history=" + (kind === "history"),
        {},
        "DELETE"
      )
    else {
      localStorage.setItem(
        guestReaderKey,
        JSON.stringify(
          guestReaderEntries().map((e) => ({
            ...e,
            ...(kind === "history"
              ? { lastReadAt: undefined, chapter: undefined }
              : { inLibrary: false }),
          }))
        )
      )
      window.dispatchEvent(new Event("reader:guest-changed"))
    }
    return true
  }
  async function importGuest() {
    const entries = guestReaderEntries()
    return readerMutation<{ imported: number; skipped: number }>(
      "/reader/me/import",
      {
        entries: entries.map((e) => ({
          storyId: e.id,
          status: e.category,
          inLibrary: e.inLibrary,
          ...(e.chapter ? { chapterId: e.chapter } : {}),
          ...(e.pageNumber !== undefined ? { pageNumber: e.pageNumber } : {}),
          ...(e.anchor ? { anchor: e.anchor } : {}),
        })),
      }
    )
  }
  return {
    entries,
    save,
    remove,
    clear,
    importGuest,
    isLoading:
      scope !== "device" && (auth.loading || (useAccount && q.isLoading)),
    isError: useAccount && q.isError,
    hasMore: useAccount && q.data?.hasMore,
    refetch: q.refetch,
  }
}
