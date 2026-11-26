"use client"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useReaderQuery, type ReaderSource } from "@/queries/reader"
import type { ReaderCatalogData } from "@/utils/reader-types"
import { ReaderState } from "@/components/reader/state"
export function ReaderRandom({ source = "gorth" }: { source?: ReaderSource }) {
  const router = useRouter(),
    q = useReaderQuery<ReaderCatalogData>("/reader/catalog", {
      limit: 100,
      source,
    })
  useEffect(() => {
    const items = q.data?.items
    if (items?.length) {
      const n = crypto.getRandomValues(new Uint32Array(1))[0] % items.length
      router.replace("/info?story=" + items[n].id)
    }
  }, [q.data, router])
  return (
    <div className="min-h-80">
      <ReaderState
        loading={q.isLoading || Boolean(q.data?.items.length)}
        error={q.isError}
        retry={() => void q.refetch()}
      />
      {q.data && !q.data.items.length && <p>Chưa có truyện được xuất bản.</p>}
    </div>
  )
}
