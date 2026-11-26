/* eslint-disable @next/next/no-img-element -- Private covers need same-origin cookies. */
import Link from "next/link"
import { BookOpen } from "@gorth-com/primitive/cores/lucide"
import { Card, CardContent } from "@gorth-com/primitive/default/card"
import type { Publication } from "@/utils/reader-types"
import type { ReaderSource } from "@/queries/reader"
import { publicationPath } from "@/utils/reader-navigation"
export function PublicationCover({
  item,
  className = "",
}: {
  item: Publication
  className?: string
}) {
  return (
    <div
      className={
        "flex aspect-[5/7] items-center justify-center overflow-hidden rounded-lg bg-muted " +
        className
      }
    >
      {item.coverUrl ? (
        <img
          src={item.coverUrl}
          alt={"Bìa " + item.title}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      ) : (
        <BookOpen
          aria-label="Chưa có ảnh bìa"
          className="size-12 text-muted-foreground"
        />
      )}
    </div>
  )
}
export function PublicationCard({
  item,
  source = "gorth",
  horizontal = false,
}: {
  item: Publication
  source?: ReaderSource
  horizontal?: boolean
}) {
  return (
    <Card>
      <CardContent
        className={"p-3 " + (horizontal ? "flex gap-4" : "space-y-3")}
      >
        <Link
          href={publicationPath(item, source)}
          className={horizontal ? "w-24 shrink-0" : "block"}
        >
          <PublicationCover item={item} />
        </Link>
        <div className="min-w-0 space-y-1">
          <Link
            href={publicationPath(item, source)}
            className="line-clamp-2 font-semibold"
          >
            {item.title}
          </Link>
          <p className="text-xs text-muted-foreground">
            {item.type} · {item.chapterCount} chương · {item.rating}
          </p>
          <p className="truncate text-sm text-muted-foreground">
            {item.authors.map((a) => a.name).join(", ")}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
export function PublicationGrid({
  items,
  source = "gorth",
}: {
  items: Publication[]
  source?: ReaderSource
}) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
      {items.map((item) => (
        <PublicationCard key={item.id} item={item} source={source} />
      ))}
    </div>
  )
}
