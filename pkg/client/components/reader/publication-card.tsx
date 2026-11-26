import Link from "next/link"
import { Badge } from "@gorth/primitive/custom/badge"
import { BookOpen, Star } from "@gorth/primitive/cores/lucide"
import { cn } from "@gorth/primitive/cores/cn"
import type { Publication } from "@/lib/reader/types"
import type { ReaderSource } from "@/services/reader"
import { publicationPath } from "@/lib/reader/navigation"

export function PublicationCover({
  item,
  className,
}: {
  item: Publication
  className?: string
}) {
  return (
    <div
      role="img"
      aria-label={`Bìa ${item.title}`}
      className={cn(
        "relative isolate aspect-[5/7] overflow-hidden rounded-lg text-white",
        className
      )}
      style={{
        background: `linear-gradient(155deg, ${item.cover.from}, ${item.cover.via}, ${item.cover.to})`,
      }}
    >
      <svg
        viewBox="0 0 240 336"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <circle
          cx="172"
          cy="88"
          r="52"
          fill={item.cover.accent}
          opacity=".85"
        />
        <path
          d="M-20 230 76 85 155 215 209 170 270 320V350H-20Z"
          fill={item.cover.from}
          opacity=".6"
        />
        <path
          d="M-10 270 70 230 135 270 250 209V350H-10Z"
          fill={item.cover.from}
        />
        <path
          d="m50 100 4-14 4 14 14 4-14 4-4 14-4-14-14-4Z"
          fill="white"
          opacity=".7"
        />
        <path d="M25 24H215V312H25Z" fill="none" stroke="white" opacity=".3" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 bg-linear-to-t from-black/80 to-transparent p-4 pt-16">
        <span className="text-[10px] font-semibold tracking-[.25em] uppercase">
          {item.type} · {item.releaseYear}
        </span>
        <span className="line-clamp-3 font-serif text-lg leading-tight font-semibold">
          {item.title}
        </span>
        <span className="text-xs text-white/75">{item.authors[0].name}</span>
      </div>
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
    <article
      className={cn(
        "group min-w-0 rounded-lg transition-colors hover:bg-primary/10",
        horizontal && "flex gap-3"
      )}
    >
      <Link
        href={publicationPath(item, source)}
        className={cn("relative block shrink-0", horizontal && "w-24 sm:w-32")}
        aria-label={`Đọc ${item.title}`}
      >
        <PublicationCover item={item} />
        <Badge className="absolute top-2 right-2">{item.type}</Badge>
      </Link>
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col gap-2 py-3",
          horizontal && "py-1"
        )}
      >
        <Link
          href={publicationPath(item, source)}
          className="line-clamp-2 text-sm font-semibold hover:text-primary"
        >
          {item.title}
        </Link>
        <Link
          href={`/author/${item.authors[0].slug}`}
          className="truncate text-xs text-muted-foreground hover:text-primary"
        >
          {item.authors[0].name}
        </Link>
        {horizontal && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {item.description}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <BookOpen className="size-3.5" />
            Ch. {item.latestChapter}
          </span>
          <span className="flex items-center gap-1">
            <Star className="size-3.5 text-primary" />
            {item.stats.rating}
          </span>
        </div>
      </div>
    </article>
  )
}

export function PublicationGrid({
  items,
  source,
  horizontal = false,
  className,
}: {
  items: Publication[]
  source?: ReaderSource
  horizontal?: boolean
  className?: string
}) {
  if (!items.length)
    return (
      <p className="rounded-lg border border-dashed p-12 text-center text-muted-foreground">
        Không tìm thấy truyện phù hợp.
      </p>
    )
  return (
    <div
      className={cn(
        horizontal
          ? "grid gap-5 lg:grid-cols-2"
          : "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6",
        className
      )}
    >
      {items.map((item) => (
        <PublicationCard
          key={item.id}
          item={item}
          source={source}
          horizontal={horizontal}
        />
      ))}
    </div>
  )
}
