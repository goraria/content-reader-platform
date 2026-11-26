"use client"
import { useState } from "react"
import Link from "next/link"
import { Button } from "@gorth-com/primitive/custom/button"
import { toast } from "@gorth-com/primitive/custom/toast"
import { PublicationCover } from "@/components/reader/publication-card"
import { ReaderState } from "@/components/reader/state"
import {
  useReaderQuery,
  readerMutation,
  type ReaderSource,
} from "@/queries/reader"
import type { PublicationData, Chapter } from "@/utils/reader-types"
import { useAuth } from "@/hooks/use-auth"
import { useReaderLibrary, libraryCategories } from "@/hooks/use-reader-library"
import { ReaderComments } from "@/features/reader/comments"
import {
  useResourceInteractionMutation,
  useResourceInteractionStateQuery,
  useResourceInteractionSummaryQuery,
} from "@/queries/resource-interactions"
export const categoryLabels = {
  reading: "Đang đọc",
  planned: "Dự định đọc",
  completed: "Đã đọc",
  on_hold: "Tạm dừng",
  dropped: "Dừng đọc",
  rereading: "Đọc lại",
}
export function ReaderPublication({
  id,
  source = "gorth",
  initialEditionId,
}: {
  id: string
  source?: ReaderSource
  initialEditionId?: string
}) {
  const auth = useAuth(),
    q = useReaderQuery<{ data: PublicationData }>("/reader/story/" + id),
    [selected, setSelected] = useState(initialEditionId),
    [page, setPage] = useState(1),
    [busy, setBusy] = useState(false),
    library = useReaderLibrary(),
    edition = selected ?? q.data?.data.editions[0]?.id,
    chapters = useReaderQuery<{ data: Chapter[]; hasMore: boolean }>(
      "/reader/edition/" + edition + "/chapter",
      { page },
      Boolean(edition)
    ),
    target = { resourceType: "story", resourceId: id },
    summary = useResourceInteractionSummaryQuery(target),
    state = useResourceInteractionStateQuery({
      ...target,
      enabled: auth.authenticated,
    }),
    [mutate] = useResourceInteractionMutation()
  async function save(category: string) {
    setBusy(true)
    try {
      await library.save(id, source, category as keyof typeof categoryLabels)
    } catch (e) {
      toast.add({
        type: "error",
        description: e instanceof Error ? e.message : "Không lưu được thư viện",
      })
    } finally {
      setBusy(false)
    }
  }
  const s = q.data?.data.publication
  return (
    <section className="space-y-6">
      <ReaderState
        loading={q.isLoading}
        error={q.isError}
        retry={() => void q.refetch()}
      />
      {s && (
        <>
          <div className="grid gap-6 md:grid-cols-[200px_1fr]">
            <PublicationCover item={s} />
            <div className="space-y-4">
              <h1 className="text-3xl font-bold tracking-tight">{s.title}</h1>
              <p>
                {s.type} · {s.rating} · {s.status} · {s.chapterCount} chương
              </p>
              <p className="flex flex-wrap gap-2 text-sm">
                Tác giả:{" "}
                {s.authors.map((author) => (
                  <Link
                    key={author.id}
                    href={"/author/" + author.slug}
                    className="underline underline-offset-4"
                  >
                    {author.name}
                  </Link>
                ))}
              </p>
              <p className="whitespace-pre-wrap text-muted-foreground">
                {s.description}
              </p>
              <p className="text-sm">
                Nguồn: {s.rightsStatement}
                {s.sourceUrl && (
                  <>
                    {" "}
                    ·{" "}
                    <a
                      href={s.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Thông tin quyền nội dung
                    </a>
                  </>
                )}
              </p>
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="Trạng thái thư viện"
                  className="h-9 rounded-md border bg-background px-2"
                  disabled={busy}
                  value={
                    library.entries.find((e) => e.id === id)?.category ?? ""
                  }
                  onChange={(e) => void save(e.target.value)}
                >
                  <option value="" disabled>
                    Thêm vào thư viện{!auth.authenticated ? " khách" : ""}
                  </option>
                  {libraryCategories.map((c) => (
                    <option value={c} key={c}>
                      {categoryLabels[c]}
                    </option>
                  ))}
                </select>
                {auth.authenticated && (
                  <Button
                    variant="outline"
                    onClick={() =>
                      void mutate({
                        ...target,
                        action: "bookmark",
                        method: state.data?.saves.includes("bookmark")
                          ? "DELETE"
                          : "PUT",
                        body: {},
                      })
                        .unwrap()
                        .catch((e: unknown) =>
                          toast.add({
                            type: "error",
                            description:
                              e instanceof Error
                                ? e.message
                                : "Không cập nhật được bookmark",
                          })
                        )
                    }
                  >
                    {state.data?.saves.includes("bookmark")
                      ? "Bỏ bookmark"
                      : "Bookmark"}
                  </Button>
                )}
                <Link
                  href={"/novel/" + id + "/character"}
                  className="rounded-md border px-3 py-2 text-sm"
                >
                  Nhân vật
                </Link>
                <Link
                  href={"/novel/" + id + "/glossary"}
                  className="rounded-md border px-3 py-2 text-sm"
                >
                  Thuật ngữ
                </Link>
                <Button
                  variant="outline"
                  disabled={!auth.authenticated}
                  onClick={() => {
                    const reason = window.prompt(
                      "Lý do báo cáo hoặc yêu cầu gỡ nội dung"
                    )
                    if (reason)
                      void readerMutation("/reader/report", {
                        resourceType: "story",
                        resourceId: id,
                        reason,
                      })
                        .then(() =>
                          toast.add({
                            type: "success",
                            description: "Đã gửi báo cáo",
                          })
                        )
                        .catch(() => undefined)
                  }}
                >
                  Báo cáo / quyền nội dung
                </Button>
              </div>
              {summary.data?.rating.ratingCount ? (
                <p>
                  {summary.data.rating.averageRating} (
                  {summary.data.rating.ratingCount} đánh giá)
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-semibold">Chương</h2>
            <select
              aria-label="Phiên bản/ngôn ngữ"
              className="h-9 rounded-md border bg-background px-2"
              value={edition ?? ""}
              onChange={(e) => {
                setSelected(e.target.value)
                setPage(1)
              }}
            >
              {q.data?.data.editions.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title} · {e.languageCode}
                </option>
              ))}
            </select>
          </div>
          <ReaderState
            loading={chapters.isLoading && Boolean(edition)}
            error={chapters.isError}
            retry={() => void chapters.refetch()}
          />
          {chapters.data?.data.map((c) => (
            <Link
              key={c.id}
              href={"/chapter/" + c.id}
              className="flex items-center justify-between rounded-lg border p-4"
            >
              <span>
                Chương {c.number}: {c.title}
              </span>
              <time className="text-sm text-muted-foreground">
                {c.publishedAt
                  ? new Date(c.publishedAt).toLocaleDateString()
                  : ""}
              </time>
            </Link>
          ))}
          {(!edition || chapters.data?.data.length === 0) && (
            <p>Chưa có chương được xuất bản.</p>
          )}
          <div className="flex gap-2">
            <Button
              disabled={page === 1}
              variant="outline"
              onClick={() => setPage((v) => v - 1)}
            >
              Trang trước
            </Button>
            <Button
              disabled={!chapters.data?.hasMore}
              variant="outline"
              onClick={() => setPage((v) => v + 1)}
            >
              Trang sau
            </Button>
          </div>
          <ReaderComments resource={id} resourceType="story" />
        </>
      )}
    </section>
  )
}
