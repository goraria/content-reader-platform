"use client"
/* eslint-disable @next/next/no-img-element -- Private page assets require same-origin cookies and cannot use the remote optimizer. */
import { useEffect, useRef, useState } from "react"
import { Button } from "@gorth-com/primitive/custom/button"
import type { ChapterPage } from "@/utils/reader-types"
export function MangaPage({
  page,
  eager = false,
  onVisible,
}: {
  page: ChapterPage
  eager?: boolean
  onVisible?: (page: number) => void
}) {
  const box = useRef<HTMLDivElement>(null),
    [near, setNear] = useState(eager),
    [error, setError] = useState(false),
    [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setNear(entry.isIntersecting)
      },
      { rootMargin: "1200px" }
    )
    const visible = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) onVisible?.(page.pageNumber)
      },
      { threshold: 0.3 }
    )
    observer.observe(el)
    visible.observe(el)
    return () => {
      observer.disconnect()
      visible.disconnect()
    }
  }, [eager, page.pageNumber, onVisible])
  return (
    <div
      ref={box}
      id={"page-" + page.pageNumber}
      data-page={page.pageNumber}
      className="relative w-full bg-muted"
      style={{ aspectRatio: page.width + "/" + page.height }}
    >
      {near && !error && (
        <img
          src={page.url + (attempt ? "?retry=" + attempt : "")}
          alt={page.alt ?? "Trang " + page.pageNumber}
          width={page.width}
          height={page.height}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-contain"
          onError={() => setError(true)}
        />
      )}{" "}
      {error && (
        <div
          role="alert"
          className="absolute inset-0 flex items-center justify-center"
        >
          <Button
            disabled={attempt >= 3}
            onClick={() => {
              setAttempt((v) => v + 1)
              setError(false)
            }}
          >
            Tải lại trang {page.pageNumber}
          </Button>
        </div>
      )}
    </div>
  )
}
