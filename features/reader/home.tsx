"use client"
import Link from "next/link"
import { ReaderCatalog } from "@/features/reader/catalog"
import type { ReaderSource } from "@/queries/reader"
export function ReaderHome({ source = "gorth" }: { source?: ReaderSource }) {
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-4 text-sm">
        <Link href="/manga">Truyện tranh</Link>
        <Link href="/novel">Tiểu thuyết</Link>
        <Link href="/latest">Chương mới</Link>
        <Link href="/studio">Bàn xuất bản</Link>
        <Link href="/my-library">Thư viện của tôi</Link>
      </div>
      <ReaderCatalog
        title="Khám phá GorDex"
        path="/"
        source={source}
        params={{ sort: "latest" }}
      />
    </div>
  )
}
