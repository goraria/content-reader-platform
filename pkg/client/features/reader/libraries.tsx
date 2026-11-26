"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { faker } from "@faker-js/faker"
import { BookOpen, Library, MoreVertical, Shuffle } from "@gorth/primitive/cores/lucide"
import { Badge } from "@gorth/primitive/custom/badge"
import { Button } from "@gorth/primitive/custom/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@gorth/primitive/custom/dropdown"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@gorth/primitive/default/card"
import { PublicationCard, PublicationCover } from "@/components/reader/publication-card"
import { getPublications } from "@/services/reader"
import { publicationPath } from "@/lib/reader/navigation"

const pageSize = 12
const libraryDefinitions = [
  { id: "want-to-read", title: "Want to read", offset: 0 },
  { id: "weekend-reading", title: "Weekend reading", offset: 12 },
  { id: "favorites", title: "Favorites", offset: 24 },
] as const

function createLibraries() {
  faker.seed(12_032_026)
  const publications = getPublications()

  return libraryDefinitions.map((library) => ({
    ...library,
    description: faker.lorem.sentence({ min: 8, max: 14 }),
    updatedAt: faker.date
      .recent({ days: 14, refDate: "2026-09-15T00:00:00.000Z" })
      .toISOString(),
    items: Array.from({ length: 36 }, (_, index) => ({
      publication: publications[(library.offset + index) % publications.length],
      savedAt: faker.date
        .recent({ days: 90, refDate: "2026-09-15T00:00:00.000Z" })
        .toISOString(),
      note: faker.lorem.sentence({ min: 5, max: 10 }),
    })),
  }))
}

export function ReaderLibraries({ selectedId }: { selectedId?: string }) {
  const libraries = useMemo(createLibraries, [])
  const selected =
    libraries.find((library) => library.id === selectedId) ?? libraries[0]
  const [visibleCount, setVisibleCount] = useState(pageSize)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const visibleItems = selected.items.slice(0, visibleCount)

  useEffect(() => setVisibleCount(pageSize), [selected.id])

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || visibleCount >= selected.items.length) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisibleCount((count) =>
            Math.min(count + pageSize, selected.items.length)
          )
        }
      },
      { rootMargin: "240px" }
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [selected.items.length, visibleCount])

  const first = selected.items[0]?.publication
  const shuffled = selected.items[7]?.publication ?? first

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <Card className="gap-4 py-4">
            <CardHeader className="px-4">
              {first ? (
                <div className="relative mx-auto w-full max-w-48">
                  <PublicationCover item={first} />
                  <Badge className="absolute right-2 bottom-2">
                    {selected.items.length} stories
                  </Badge>
                </div>
              ) : null}
            </CardHeader>
            <CardContent className="flex flex-col gap-4 border-y p-4">
              <div className="flex flex-col gap-1">
                <CardTitle className="text-lg">{selected.title}</CardTitle>
                <CardDescription>{selected.description}</CardDescription>
                <CardDescription className="text-xs">
                  Updated {new Date(selected.updatedAt).toLocaleDateString("en-US")}
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  disabled={!first}
                  nativeButton={false}
                  render={first ? <Link href={publicationPath(first)} /> : <span />}
                >
                  <BookOpen />
                  Read all
                </Button>
                <Button
                  className="flex-1"
                  variant="outline"
                  disabled={!shuffled}
                  nativeButton={false}
                  render={
                    shuffled ? <Link href={publicationPath(shuffled)} /> : <span />
                  }
                >
                  <Shuffle />
                  Shuffle
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label="Library options"
                    render={<Button size="icon" variant="outline" />}
                  >
                    <MoreVertical />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>Rename library</DropdownMenuItem>
                    <DropdownMenuItem>Share library</DropdownMenuItem>
                    <DropdownMenuItem variant="destructive">
                      Delete library
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col items-start gap-2 px-4">
              <CardTitle className="text-base">Libraries</CardTitle>
              <div className="flex w-full flex-col gap-1">
                {libraries.map((library) => (
                  <Button
                    key={library.id}
                    nativeButton={false}
                    render={<Link href={`/library?library=${library.id}`} />}
                    variant={library.id === selected.id ? "default" : "ghost"}
                    className="w-full justify-start"
                  >
                    <Library />
                    <span className="truncate">{library.title}</span>
                  </Button>
                ))}
              </div>
            </CardFooter>
          </Card>
        </aside>

        <section className="flex flex-col gap-4 lg:col-span-2">
          {visibleItems.map(({ publication, savedAt, note }, index) => (
            <div
              key={`${selected.id}-${publication.id}-${index}`}
              className="border-b pb-4 last:border-b-0"
            >
              <PublicationCard item={publication} horizontal />
              <div className="mt-2 flex min-w-0 items-center gap-2 pl-27 text-xs text-muted-foreground sm:pl-35">
                <span className="shrink-0">
                  Saved {new Date(savedAt).toLocaleDateString("en-US")}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{note}</span>
              </div>
            </div>
          ))}
          <div ref={sentinelRef} className="h-px" aria-hidden="true" />
          <p className="text-center text-sm text-muted-foreground">
            Showing {visibleItems.length} of {selected.items.length} stories
          </p>
        </section>
      </div>
    </div>
  )
}
