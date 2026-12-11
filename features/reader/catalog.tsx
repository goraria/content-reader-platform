"use client"
import Link from "next/link"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@gorth-com/primitive/custom/tabs"
import { Badge } from "@gorth-com/primitive/custom/badge"
import { CatalogFilterForm } from "@/components/form/catalog-filter"
import { PageHeading } from "@/components/reader/page-heading"
import {
  PublicationCard,
  PublicationGrid,
} from "@/components/reader/publication-card"
import { ReaderState } from "@/components/reader/state"
import { useReaderQuery, type ReaderSource } from "@/queries/reader"
import { readerPageHref } from "@/utils/reader-navigation"
import {
  type ReaderSearchParams,
  type ReaderCatalogData,
} from "@/utils/reader-types"

interface TaxonomyItem {
  id: string
  name: string
}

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
  const people = useReaderQuery<{ data: TaxonomyItem[] }>(
    "/reader/taxonomy/person",
    {},
    advanced
  )
  const tagOptions = useReaderQuery<{ data: TaxonomyItem[] }>(
    "/reader/taxonomy/tag",
    {},
    advanced
  )
  const genres = useReaderQuery<{ data: TaxonomyItem[] }>(
    "/reader/taxonomy/genre",
    {},
    advanced
  )
  const options = [
    ...new Set(
      [...(genres.data?.data ?? []), ...(tagOptions.data?.data ?? [])].map(
        (item) => item.name
      )
    ),
  ]
  return (
    <section className="space-y-6">
      <PageHeading title={title} description={description} />
      <CatalogFilterForm key={JSON.stringify(params)} params={params} path={path}
        advanced={advanced} people={people.data?.data ?? []} tags={options} />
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
          <Tabs defaultValue="grid">
            <TabsList aria-label="Kiểu xem">
              <TabsTrigger value="grid">Lưới</TabsTrigger>
              <TabsTrigger value="list">Danh sách</TabsTrigger>
            </TabsList>
            <TabsContent value="grid">
              <PublicationGrid items={query.data.items} source={source} />
            </TabsContent>
            <TabsContent value="list" className="flex flex-col gap-3">
              {query.data.items.map((item) => (
                <PublicationCard
                  key={item.id}
                  item={item}
                  source={source}
                  horizontal
                />
              ))}
            </TabsContent>
          </Tabs>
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
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(data as { id: string; name: string }[] | undefined)?.map((t) => (
              <Link
                className="flex items-center rounded-lg border bg-card p-3 hover:bg-muted"
                key={t.id}
                href={"/advanced-search?tags=" + encodeURIComponent(t.name)}
              >
                <Badge variant="outline">{t.name}</Badge>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}
