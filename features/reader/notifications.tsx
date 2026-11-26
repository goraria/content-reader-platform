"use client"
import { useState } from "react"
import Link from "next/link"
import { Button } from "@gorth-com/primitive/custom/button"
import { useReaderQuery, readerMutation } from "@/queries/reader"
import { ReaderState } from "@/components/reader/state"
import { toast } from "@gorth-com/primitive/custom/toast"
export function ReaderNotificationList() {
  const [offset, setOffset] = useState(0),
    q = useReaderQuery<{
      data: {
        id: string
        title: string
        body: string | null
        createdAt: string
        readAt: string | null
        actionUrl: string | null
      }[]
      pagination: { hasMore: boolean }
    }>("/notification", { limit: 20, offset }, true, true)
  async function read(id?: string) {
    try {
      await readerMutation(
        "/notification/read" + (id ? "?id=" + id : ""),
        {},
        "PATCH"
      )
      await q.refetch()
    } catch (e) {
      toast.add({
        type: "error",
        description:
          e instanceof Error ? e.message : "Không cập nhật được thông báo",
      })
    }
  }
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Thông báo</h1>
      <Button variant="outline" onClick={() => void read()}>
        Đánh dấu tất cả đã đọc
      </Button>
      <Link href="/setting/notification" className="ml-4 text-sm">
        Tùy chọn gửi
      </Link>
      <ReaderState
        loading={q.isLoading}
        error={q.isError}
        retry={() => void q.refetch()}
      />
      {q.data?.data.map((n) => (
        <article key={n.id} className="space-y-2 rounded-lg border p-4">
          <h2 className="font-semibold">{n.title}</h2>
          <p>{n.body}</p>
          <time className="text-sm text-muted-foreground">
            {new Date(n.createdAt).toLocaleString()}
          </time>
          {n.actionUrl && /^https?:\/\//.test(n.actionUrl) && (
            <a className="ml-3 text-sm" href={n.actionUrl}>
              Xem nội dung
            </a>
          )}
          {!n.readAt && (
            <Button variant="ghost" onClick={() => void read(n.id)}>
              Đánh dấu đã đọc
            </Button>
          )}
        </article>
      ))}
      {q.data?.data.length === 0 && <p>Không có thông báo.</p>}
      <div className="flex gap-2">
        <Button
          disabled={!offset}
          onClick={() => setOffset((v) => Math.max(0, v - 20))}
        >
          Trang trước
        </Button>
        <Button
          disabled={!q.data?.pagination.hasMore}
          onClick={() => setOffset((v) => v + 20)}
        >
          Trang sau
        </Button>
      </div>
    </section>
  )
}
