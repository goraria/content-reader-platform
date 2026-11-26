"use client"
import { useEffect, useRef, useState } from "react"
import { useAuth } from "@/hooks/use-auth"
import { useReaderQuery, readerMutation } from "@/queries/reader"
import { guestReaderEntries, saveGuestReader } from "@/hooks/use-reader-library"
import type { ReaderProgress } from "@/utils/reader-types"
export function useReaderProgress(
  storyId: string,
  chapterId: string,
  position: { pageNumber?: number; anchor?: string; progressPercent: number }
) {
  const auth = useAuth(),
    q = useReaderQuery<{ data: ReaderProgress | null }>(
      "/reader/me/progress/" + storyId,
      {},
      true,
      true
    ),
    version = useRef<number | null>(null),
    [error, setError] = useState<string | null>(null),
    [saving, setSaving] = useState(false),
    [retry, setRetry] = useState(0),
    last = useRef("")
  const { pageNumber, anchor, progressPercent } = position
  useEffect(() => {
    version.current = q.data?.data?.version ?? (q.data ? 0 : null)
    last.current = ""
  }, [auth.account?.id, storyId, q.data])
  useEffect(() => {
    if (
      auth.loading ||
      saving ||
      (auth.authenticated && (q.isFetching || version.current === null)) ||
      error
    )
      return
    const snapshot = { pageNumber, anchor, progressPercent }
    const signature = JSON.stringify({ chapterId, ...snapshot })
    if (last.current === signature) return
    const subject = auth.account?.id
    const timer = setTimeout(() => {
      if (auth.authenticated) {
        setSaving(true)
        void readerMutation<{ version: number }>(
          "/reader/me/progress",
          { storyId, chapterId, ...snapshot, version: version.current ?? 0 },
          "PUT"
        )
          .then((result) => {
            if (subject === auth.account?.id) {
              version.current = result.version
              last.current = signature
            }
          })
          .catch((e) =>
            setError(
              e instanceof Error ? e.message : "Không lưu được vị trí đọc."
            )
          )
          .finally(() => setSaving(false))
      } else {
        try {
          const old = guestReaderEntries().find((e) => e.id === storyId)
          saveGuestReader({
            ...old,
            id: storyId,
            source: "gorth",
            category: old?.category ?? "reading",
            inLibrary: old?.inLibrary ?? false,
            chapter: chapterId,
            ...snapshot,
            updatedAt: new Date().toISOString(),
            lastReadAt: new Date().toISOString(),
          })
          last.current = signature
        } catch {
          setError("Không lưu được dữ liệu khách.")
        }
      }
    }, 1200)
    return () => clearTimeout(timer)
  }, [
    auth.account?.id,
    auth.authenticated,
    auth.loading,
    chapterId,
    storyId,
    pageNumber,
    anchor,
    progressPercent,
    q.isFetching,
    saving,
    error,
    retry,
  ])
  return {
    resume:
      q.data?.data ??
      (!auth.authenticated
        ? guestReaderEntries().find((e) => e.id === storyId)
        : null),
    saving,
    error,
    retry: async () => {
      setError(null)
      await q.refetch()
      setRetry((n) => n + 1)
    },
  }
}
