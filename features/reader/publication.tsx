"use client"
import { useState } from "react"
import Link from "next/link"
import { Button } from "@gorth-com/primitive/custom/button"
import { toast } from "@gorth-com/primitive/custom/toast"
import {
  PublicationCover,
  PublicationGrid,
} from "@/components/reader/publication-card"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@gorth-com/primitive/custom/tabs"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card"
import { Badge } from "@gorth-com/primitive/custom/badge"
import { ReaderState } from "@/components/reader/state"
import {
  useReaderQuery,
  readerMutation,
  type ReaderSource,
} from "@/queries/reader"
import type {
  PublicationData,
  Chapter,
  ReaderCatalogData,
  Publication,
} from "@/utils/reader-types"
import { useAuth } from "@/hooks/use-auth"
import { useReaderLibrary, libraryCategories } from "@/hooks/use-reader-library"
import { ReaderComments } from "@/features/reader/comments"
import {
  useResourceInteractionMutation,
  useResourceInteractionStateQuery,
  useResourceInteractionSummaryQuery,
} from "@/queries/resource-interactions"
import { libraryCategoryLabels as categoryLabels } from "@/utils/renderer"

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
    edition =
      q.data?.data.editions.find((item) => item.id === selected)?.id ??
      q.data?.data.editions[0]?.id,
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
          <div className="relative overflow-hidden rounded-xl bg-card">
            <PublicationCover
              item={s}
              className="absolute inset-0 size-full opacity-15"
            />
            <div className="relative grid gap-6 p-6 md:grid-cols-[200px_minmax(0,1fr)]">
              <PublicationCover item={s} />
              <div className="flex min-w-0 flex-col gap-4">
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
          </div>
          <div className="grid items-start gap-6 xl:grid-cols-3">
            <Tabs defaultValue="chapters" className="min-w-0 xl:col-span-2">
              <TabsList className="h-auto flex-wrap">
                <TabsTrigger value="chapters">Chương</TabsTrigger>
                <TabsTrigger value="comments">Bình luận</TabsTrigger>
                <TabsTrigger value="recommendations">Gợi ý</TabsTrigger>
              </TabsList>
              <TabsContent value="chapters" className="flex flex-col gap-4">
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
              </TabsContent>
              <TabsContent value="comments">
                <ReaderComments resource={id} resourceType="story" />
              </TabsContent>
              <TabsContent value="recommendations">
                <RelatedPublications story={s} source={source} />
              </TabsContent>
            </Tabs>
            <aside className="xl:sticky xl:top-20">
              <Card>
                <CardHeader>
                  <CardTitle>Thông tin truyện</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  {s.description && (
                    <p className="whitespace-pre-wrap text-sm">
                      {s.description}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {s.releaseYear && (
                      <Badge variant="outline">{s.releaseYear}</Badge>
                    )}
                    {s.originalLanguageCode && (
                      <Badge variant="outline">{s.originalLanguageCode}</Badge>
                    )}
                    {[...new Set([...s.genres, ...s.tags])].map((tag) => (
                      <Badge variant="secondary" key={tag}>
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </aside>
          </div>
        </>
      )}
    </section>
  )
}

function RelatedPublications({
  story,
  source,
}: {
  story: Publication
  source: ReaderSource
}) {
  const query = useReaderQuery<ReaderCatalogData>("/reader/catalog", {
    type: story.type,
    tags: story.genres[0],
  })
  const items =
    query.data?.items.filter((item) => item.id !== story.id).slice(0, 6) ?? []
  return (
    <>
      <ReaderState
        loading={query.isLoading}
        error={query.isError}
        retry={() => void query.refetch()}
      />
      {query.isSuccess &&
        (items.length ? (
          <PublicationGrid items={items} source={source} />
        ) : (
          <p>Chưa có truyện gợi ý.</p>
        ))}
    </>
  )
}
