"use client"

import { useEffect, useEffectEvent } from "react"

import { useReaderLibrary } from "@/hooks/use-reader-library"
import type { ReaderSource } from "@/services/reader"

const readingHistoryThresholdMs = 30_000

interface ReadingHistoryOptions {
  publicationId: string
  chapterId: string
  source: ReaderSource
}

export function useReadingHistory({
  publicationId,
  chapterId,
  source,
}: ReadingHistoryOptions) {
  const history = useReaderLibrary("history")
  const saveHistory = useEffectEvent(() => {
    history.save(publicationId, source, "reading", chapterId)
  })

  useEffect(() => {
    let elapsedMs = 0
    let visibleSince: number | null = null
    let timer: number | null = null
    let saved = false

    const clearTimer = () => {
      if (timer) window.clearTimeout(timer)
      timer = null
    }

    const pause = () => {
      if (visibleSince !== null) {
        elapsedMs += performance.now() - visibleSince
        visibleSince = null
      }
      clearTimer()
    }

    const start = () => {
      if (saved || document.visibilityState !== "visible") return

      visibleSince = performance.now()
      timer = window.setTimeout(() => {
        saved = true
        visibleSince = null
        saveHistory()
      }, Math.max(0, readingHistoryThresholdMs - elapsedMs))
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") start()
      else pause()
    }

    start()
    document.addEventListener("visibilitychange", handleVisibilityChange)

    return () => {
      pause()
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [chapterId, publicationId, source])
}
