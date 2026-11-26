"use client"
import Link from "next/link"
import { Button } from "@gorth-com/primitive/custom/button"
import { Input } from "@gorth-com/primitive/default/input"
import { PageHeading } from "@/components/reader/page-heading"
import { PublicationGrid } from "@/components/reader/publication-card"
import { ReaderState } from "@/components/reader/state"
import { useReaderQuery, type ReaderSource } from "@/queries/reader"
import { readerPageHref } from "@/utils/reader-navigation"
import {
  publicationKinds,
  publicationStatuses,
  contentRatings,
  type ReaderSearchParams,
  type ReaderCatalogData,
} from "@/utils/reader-types"
export function ReaderCatalog({
  title = "Khám phá",
  description = "",
  params = {},
  path = "/advanced-search",
  source = "gorth",
  advanced = false,
}: {
  title?: string
  description?: string
  params?: ReaderSearchParams
  path?: string
  source?: ReaderSource
  advanced?: boolean
}) {
  const query = useReaderQuery<ReaderCatalogData>("/reader/catalog", params)
  return (
    <section className="space-y-6">
      <PageHeading title={title} description={description} />
      <form action={path} className="flex flex-wrap gap-3">
        <Input
          aria-label="Tìm truyện"
          name="q"
          defaultValue={String(params.q ?? "")}
          placeholder="Tên truyện, mô tả…"
          className="min-w-48 flex-1"
        />
        {params.collection && (
          <input
            type="hidden"
            name="collection"
            value={String(params.collection)}
          />
        )}
        <select
          aria-label="Sắp xếp"
          name="sort"
          defaultValue={String(params.sort ?? "updated")}
          className="h-9 rounded-md border bg-background px-3"
        >
          {[
            ["updated", "Mới cập nhật"],
            ["created", "Mới thêm"],
            ["latest", "Chương mới"],
            ["title", "Tên truyện"],
          ].map(([v, n]) => (
            <option key={v} value={v}>
              {n}
            </option>
          ))}
        </select>
        {advanced && (
          <>
            <select
              aria-label="Loại truyện"
              name="type"
              defaultValue={String(params.type ?? "")}
              className="h-9 rounded-md border bg-background px-3"
            >
              <option value="">Mọi loại</option>
              {publicationKinds.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <select
              aria-label="Trạng thái"
              name="status"
              defaultValue={String(params.status ?? "")}
              className="h-9 rounded-md border bg-background px-3"
            >
              <option value="">Mọi trạng thái</option>
              {publicationStatuses.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <select
              aria-label="Nhãn độ tuổi"
              name="rating"
              defaultValue={String(params.rating ?? "")}
              className="h-9 rounded-md border bg-background px-3"
            >
              <option value="">Mọi nhãn được phép</option>
              {contentRatings.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <Input
              name="language"
              aria-label="Ngôn ngữ"
              placeholder="Ngôn ngữ (vi, en…)"
              defaultValue={String(params.language ?? "")}
            />
            <Input
              name="tags"
              aria-label="Thể loại và chủ đề"
              placeholder="Thể loại/chủ đề, cách bằng dấu phẩy"
              defaultValue={String(params.tags ?? "")}
            />
            <Input
              name="exclude"
              aria-label="Loại trừ chủ đề"
              placeholder="Loại trừ chủ đề"
              defaultValue={String(params.exclude ?? "")}
            />
          </>
        )}
        <Button type="submit">Tìm kiếm</Button>
        <Link href={path} className="inline-flex h-9 items-center text-sm">
          Đặt lại
        </Link>
      </form>
      <ReaderState
        loading={query.isLoading}
        error={query.isError}
        retry={() => void query.refetch()}
      />
      {query.data && (
        <>
          <p className="text-sm text-muted-foreground">
            {query.data.total} truyện trong catalog, trước khi áp quyết định
            kiểm duyệt mới nhất.
          </p>
          <PublicationGrid items={query.data.items} source={source} />
          {!query.data.items.length && <p>Chưa có truyện phù hợp.</p>}
          <nav className="flex items-center justify-center gap-4">
            {query.data.page > 1 && (
              <Link href={readerPageHref(path, params, query.data.page - 1)}>
                Trang trước
              </Link>
            )}
            <span>Trang {query.data.page}</span>
            {query.data.hasMore && (
              <Link href={readerPageHref(path, params, query.data.page + 1)}>
                Trang sau
              </Link>
            )}
          </nav>
        </>
      )}
    </section>
  )
}
export function ReaderTags() {
  const tags = useReaderQuery<{
      data: { id: string; name: string; slug: string }[]
    }>("/reader/taxonomy/tag"),
    genres = useReaderQuery<{
      data: { id: string; name: string; slug: string }[]
    }>("/reader/taxonomy/genre")
  return (
    <section className="space-y-4">
      <PageHeading title="Thể loại và chủ đề" />
      <ReaderState
        loading={tags.isLoading || genres.isLoading}
        error={tags.isError || genres.isError}
        retry={() => {
          void tags.refetch()
          void genres.refetch()
        }}
      />
      {[
        ["Thể loại", genres.data?.data],
        ["Chủ đề", tags.data?.data],
      ].map(([title, data]) => (
        <div key={String(title)} className="space-y-3">
          <h2 className="text-xl font-semibold">{String(title)}</h2>
          <div className="flex flex-wrap gap-2">
            {(data as { id: string; name: string }[] | undefined)?.map((t) => (
              <Link
                className="rounded-md border px-3 py-2"
                key={t.id}
                href={"/advanced-search?tags=" + encodeURIComponent(t.name)}
              >
                {t.name}
              </Link>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}
