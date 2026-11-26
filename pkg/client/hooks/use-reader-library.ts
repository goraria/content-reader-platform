"use client"

import { useMemo, useSyncExternalStore } from "react"
import { z } from "@gorth/structure/cores/zod"
import {
  getPublication,
  getChapters,
  type ReaderSource,
} from "@/services/reader"

export const libraryCategories = [
  "reading",
  "planned",
  "completed",
  "on_hold",
  "dropped",
  "rereading",
] as const
export type LibraryCategory = (typeof libraryCategories)[number]
const entrySchema = z.object({
  id: z.string(),
  source: z.enum(["gorth", "moetruyen"]),
  category: z.enum(libraryCategories),
  chapter: z.string().optional(),
  updatedAt: z.string(),
})
export type ReaderEntry = z.infer<typeof entrySchema>
const eventName = "reader-library-change"

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify)
  window.addEventListener(eventName, notify)
  return () => {
    window.removeEventListener("storage", notify)
    window.removeEventListener(eventName, notify)
  }
}
function read(key: string) {
  try {
    return localStorage.getItem(key) ?? "[]"
  } catch {
    return "[]"
  }
}
function parse(text: string): ReaderEntry[] {
  try {
    const stored: unknown = JSON.parse(text)
    const normalized = Array.isArray(stored)
      ? stored.map((item) =>
          item && typeof item === "object" && item.category === "paused"
            ? { ...item, category: "on_hold" }
            : item
        )
      : stored
    const result = z.array(entrySchema).safeParse(normalized)
    if (!result.success) return []
    return result.data.map((entry) => {
      const story = getPublication(entry.id, entry.source)
      if (!story) return entry
      const legacyChapter = /^publication-\d+-chapter-(\d+)$/.exec(
        entry.chapter ?? ""
      )
      return {
        ...entry,
        id: story.id,
        chapter: legacyChapter
          ? getChapters(story)[Number(legacyChapter[1]) - 1]?.id
          : entry.chapter,
      }
    })
  } catch {
    return []
  }
}

export function useReaderLibrary(kind: "library" | "history" = "library") {
  const key = `gorth.reader.${kind}`
  const snapshot = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => "[]"
  )
  const entries = useMemo(() => parse(snapshot), [snapshot])
  function write(next: ReaderEntry[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next.slice(0, 500)))
      window.dispatchEvent(new Event(eventName))
      return true
    } catch {
      return false
    }
  }
  function save(
    id: string,
    source: ReaderSource,
    category: LibraryCategory = "reading",
    chapter?: string
  ) {
    const current = parse(read(key))
    const existing = current.find(
      (item) => item.id === id && item.source === source
    )
    return write([
      {
        id,
        source,
        category,
        chapter: chapter ?? existing?.chapter,
        updatedAt: new Date().toISOString(),
      },
      ...current.filter((item) => item.id !== id || item.source !== source),
    ])
  }
  function remove(id: string, source: ReaderSource) {
    return write(
      parse(read(key)).filter(
        (item) => item.id !== id || item.source !== source
      )
    )
  }
  return { entries, save, remove, clear: () => write([]) }
}
