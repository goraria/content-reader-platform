"use client"
import { useState } from "react"
import Link from "next/link"
import { Input } from "@gorth-com/primitive/default/input"
import { useReaderQuery } from "@/queries/reader"
import { ReaderState } from "@/components/reader/state"
export function ReaderSearch() {
  const [text, setText] = useState(""),
    q = useReaderQuery<{
      data: {
        id: string
        title: string
        description: string
        url: string
        resourceType: string
      }[]
    }>("/reader/search", { q: text }, text.trim().length >= 2)
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Tìm trong truyện và chương</h1>
      <Input
        aria-label="Tìm trong truyện và chương"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Nhập ít nhất hai ký tự…"
      />
      <ReaderState
        loading={q.isLoading}
        error={q.isError}
        retry={() => void q.refetch()}
      />
      {q.data?.data.map((item) => (
        <Link
          href={item.url}
          key={item.id}
          className="block space-y-1 rounded-lg border p-4"
        >
          <h2 className="font-semibold">{item.title}</h2>
          <p className="text-sm text-muted-foreground">{item.description}</p>
        </Link>
      ))}
      {q.data?.data.length === 0 && <p>Không có nội dung phù hợp.</p>}
    </section>
  )
}
