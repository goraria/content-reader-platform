"use client"
import { useState } from "react"
import Link from "next/link"
import { Button } from "@gorth-com/primitive/custom/button"
import { toast } from "@gorth-com/primitive/custom/toast"
import { useReaderLibrary, type ReaderEntry } from "@/hooks/use-reader-library"
import { useAuth } from "@/hooks/use-auth"
import { useReaderQuery } from "@/queries/reader"
import type { PublicationData } from "@/utils/reader-types"
import { PublicationCard } from "@/components/reader/publication-card"
import { ReaderState } from "@/components/reader/state"
import { categoryLabels } from "@/features/reader/publication"
function LibraryItem({
  entry,
  remove,
}: {
  entry: ReaderEntry
  remove: () => void
}) {
  const q = useReaderQuery<{ data: PublicationData }>(
    "/reader/story/" + entry.id,
    {},
    !entry.publication
  )
  const publication = entry.publication ?? q.data?.data.publication
  return (
    <div className="space-y-3 rounded-lg border p-4">
      {publication ? (
        <PublicationCard item={publication} horizontal />
      ) : (
        <p>{q.isError ? "Nội dung không còn khả dụng." : "Đang tải truyện…"}</p>
      )}
      <p className="text-sm text-muted-foreground">
        {categoryLabels[entry.category]} ·{" "}
        {new Date(entry.updatedAt).toLocaleDateString()}
      </p>
      <div className="flex gap-2">
        {entry.chapter && (
          <Link
            href={"/chapter/" + entry.chapter}
            className="rounded-md border px-3 py-2 text-sm"
          >
            Đọc tiếp
          </Link>
        )}
        <Button variant="ghost" onClick={remove}>
          Xóa khỏi danh sách
        </Button>
      </div>
    </div>
  )
}
export function ReaderLibrary({ history = false }: { history?: boolean }) {
  const [page, setPage] = useState(1),
    [busy, setBusy] = useState(false),
    auth = useAuth(),
    store = useReaderLibrary(history ? "history" : "library", page)
  async function action(fn: () => Promise<unknown>) {
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      toast.add({
        type: "error",
        description: e instanceof Error ? e.message : "Không lưu được thay đổi",
      })
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold">
        {history ? "Lịch sử đọc" : "Thư viện của tôi"}
      </h1>
      <p className="text-muted-foreground">
        {auth.authenticated
          ? "Dữ liệu theo tài khoản, đồng bộ trên server."
          : "Bạn đang dùng thư viện khách trên trình duyệt này; dữ liệu chưa thuộc tài khoản nào."}
      </p>
      <div className="flex gap-3">
        {auth.authenticated && (
          <Button
            disabled={busy}
            variant="outline"
            onClick={() => {
              if (
                window.confirm(
                  "Nhập dữ liệu khách trên trình duyệt vào tài khoản hiện tại? Dữ liệu trên server được giữ khi trùng."
                )
              )
                void action(async () => {
                  const r = await store.importGuest()
                  toast.add({
                    type: "success",
                    description:
                      "Đã nhập " +
                      r.imported +
                      " mục; giữ nguyên " +
                      r.skipped +
                      " mục hiện có.",
                  })
                })
            }}
          >
            Nhập dữ liệu khách
          </Button>
        )}
        <Button
          disabled={busy}
          variant="outline"
          onClick={() => {
            if (window.confirm("Xóa danh sách này của tài khoản hiện tại?"))
              void action(() => store.clear())
          }}
        >
          Xóa danh sách
        </Button>
      </div>
      <ReaderState
        loading={store.isLoading}
        error={store.isError}
        retry={() => void store.refetch()}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {store.entries.map((e) => (
          <LibraryItem
            key={e.id}
            entry={e}
            remove={() => void action(() => store.remove(e.id))}
          />
        ))}
      </div>
      {!store.isLoading && !store.entries.length && (
        <p>Danh sách đang trống.</p>
      )}
      <div className="flex gap-3">
        <Button
          disabled={page === 1}
          variant="outline"
          onClick={() => setPage((v) => v - 1)}
        >
          Trang trước
        </Button>
        <Button
          disabled={!store.hasMore}
          variant="outline"
          onClick={() => setPage((v) => v + 1)}
        >
          Trang sau
        </Button>
      </div>
    </section>
  )
}
