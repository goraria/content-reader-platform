"use client"
import { useState } from "react"
import Link from "next/link"
import { Input } from "@gorth-com/primitive/default/input"
import { Button } from "@gorth-com/primitive/custom/button"
import { useReaderQuery, type ReaderSource } from "@/queries/reader"
import { ReaderState } from "@/components/reader/state"
import { NavIdentity } from "@gorth-com/primitive/dashboard/nav-user"
export function ReaderGroups({
  source = "gorth",
  query = "",
}: {
  source?: ReaderSource
  query?: string
}) {
  const [page, setPage] = useState(1),
    [q, setQ] = useState(query),
    data = useReaderQuery<{
      data: { id: string; name: string; description: string }[]
    }>("/reader/taxonomy/group", { q, page, source })
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Nhóm dịch</h1>
      <Input
        aria-label="Tìm nhóm dịch"
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          setPage(1)
        }}
        placeholder="Tìm nhóm dịch…"
      />
      <ReaderState
        loading={data.isLoading}
        error={data.isError}
        retry={() => void data.refetch()}
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.data?.data.map((g) => (
          <Link
            key={g.id}
            href={"/group/" + g.id}
            className="block rounded-lg border p-4"
          >
            <NavIdentity user={{ name: g.name }} description={g.description} />
          </Link>
        ))}
      </div>
      <div className="flex gap-2">
        <Button disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
          Trang trước
        </Button>
        <Button
          disabled={(data.data?.data.length ?? 0) < 40}
          onClick={() => setPage((p) => p + 1)}
        >
          Trang sau
        </Button>
      </div>
    </section>
  )
}
