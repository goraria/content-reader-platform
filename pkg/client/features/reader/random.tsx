"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@gorth/primitive/custom/button"
import { Shuffle } from "@gorth/primitive/cores/lucide"
import { getPublications, type ReaderSource } from "@/services/reader"
import { publicationPath } from "@/lib/reader/navigation"
export function ReaderRandom({ source = "gorth" }: { source?: ReaderSource }) {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const timeout = setTimeout(() => {
      const items = getPublications(source)
      const random = crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296
      router.replace(
        publicationPath(items[Math.floor(random * items.length)], source)
      )
      setReady(true)
    }, 300)
    return () => clearTimeout(timeout)
  }, [source, router])
  return (
    <div
      role="status"
      className="flex min-h-96 flex-col items-center justify-center gap-4"
    >
      <Shuffle className="size-10 text-primary" />
      <p>Đang chọn một câu chuyện dành cho bạn...</p>
      {ready && (
        <Button onClick={() => router.push("/latest")}>Khám phá truyện</Button>
      )}
    </div>
  )
}
