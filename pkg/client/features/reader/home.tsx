"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Button } from "@gorth/primitive/custom/button"
import { Badge } from "@gorth/primitive/custom/badge"
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@gorth/primitive/default/carousel"
import { cn } from "@gorth/primitive/cores/cn"
import {
  BookOpen,
  Star,
} from "@gorth/primitive/cores/lucide"
import {
  PublicationCard,
  PublicationCover,
  PublicationGrid,
} from "@/components/reader/publication-card"
import { SectionHeading } from "@/components/reader/page-heading"
import {
  getCatalog,
  getPublications,
  type ReaderSource,
} from "@/services/reader"
import { publicationPath, readerPath } from "@/lib/reader/navigation"
import { ReaderComments } from "@/features/reader/comments"

export function ReaderHome({ source = "gorth" }: { source?: ReaderSource }) {
  const items = getPublications(source)
  const featured = items.slice(0, 6)
  const [api, setApi] = useState<CarouselApi>()
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    if (!api) return

    const updateCurrent = () => setCurrent(api.selectedScrollSnap())
    const interval = window.setInterval(() => api.scrollNext(), 6_000)

    updateCurrent()
    api.on("select", updateCurrent)

    return () => {
      window.clearInterval(interval)
      api.off("select", updateCurrent)
    }
  }, [api])

  return (
    <div className="flex flex-col gap-9">
      <section aria-label="Featured stories" className="relative">
        <Carousel
          setApi={setApi}
          opts={{ loop: true }}
          className="h-[384px] max-h-[384px] w-full overflow-hidden rounded-2xl bg-card"
        >
          <CarouselContent className="ml-0 h-[384px] max-h-[384px]">
            {featured.map((item, index) => (
              <CarouselItem
                key={item.id}
                className="h-[384px] max-h-[384px] overflow-hidden pl-0"
              >
                <div className="relative h-[384px] max-h-[384px] overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                      background: `linear-gradient(120deg, ${item.cover.from}, ${item.cover.to})`,
                    }}
                  />
                  <div className="absolute inset-0 bg-linear-to-r from-black via-black/70 to-black/10" />
                  <div className="absolute inset-0 bg-linear-to-t from-black/90 via-transparent to-black/15" />

                  <div className="relative z-10 flex h-full gap-6 p-6 text-white sm:p-10 lg:p-16">
                    <Link
                      href={publicationPath(item, source)}
                      className="hidden h-full shrink-0 md:block"
                    >
                      <PublicationCover
                        item={item}
                        className="h-full w-auto ring-1 ring-white/20"
                      />
                    </Link>
                    <div className="flex min-w-0 max-w-2xl flex-1 flex-col gap-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge className="border-0 bg-primary text-primary-foreground">
                          Featured
                        </Badge>
                        <span className="text-sm">{item.type}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-sm">{item.releaseYear}</span>
                        <span aria-hidden="true">·</span>
                        <span className="flex items-center gap-1 text-sm">
                          <Star className="size-4 fill-current" />
                          {item.stats.rating} / 5
                        </span>
                      </div>
                      <div className="flex min-h-0 flex-1 flex-col justify-center gap-3">
                        <h1 className="line-clamp-2 max-w-xl text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
                          {item.title}
                        </h1>
                        <p className="line-clamp-2 max-w-xl text-sm leading-6 text-white/75 sm:text-base">
                          {item.description}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-3">
                        <Button
                          nativeButton={false}
                          render={<Link href={publicationPath(item, source)} />}
                        >
                          <BookOpen />
                          Read now
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="left-4 hidden border-0 bg-black/30 text-white hover:bg-black/50 sm:inline-flex" />
          <CarouselNext className="right-4 hidden border-0 bg-black/30 text-white hover:bg-black/50 sm:inline-flex" />
        </Carousel>

        <div className="absolute bottom-5 right-6 z-20 flex gap-2 lg:right-10">
          {featured.map((item, index) => (
            <button
              key={`indicator-${item.id}`}
              type="button"
              className={cn(
                "h-1.5 rounded-full bg-white/45 transition-all",
                current === index ? "w-8 bg-white" : "w-3 hover:bg-white/70"
              )}
              aria-label={`Show featured story ${index + 1}`}
              aria-current={current === index}
              onClick={() => api?.scrollTo(index)}
            />
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-4">
        <SectionHeading
          title="Latest Updates"
          href={readerPath("/latest", source)}
        />
        <PublicationGrid
          items={getCatalog({}, source).items.slice(0, 12)}
          source={source}
        />
      </section>
      {source === "gorth" && (
        <section className="flex flex-col gap-4">
          <SectionHeading title="Novels" href="/novel" />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/novel?type=novel" />}
            >
              Novel
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/novel?type=web_novel" />}
            >
              Web novel
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/novel?type=light_novel" />}
            >
              Light novel
            </Button>
          </div>
          <PublicationGrid
            items={getCatalog({ collection: "novel" }).items.slice(0, 6)}
          />
        </section>
      )}
      <section className="flex flex-col gap-4">
        <SectionHeading
          title="New Releases"
          href={readerPath("/recent", source)}
        />
        <Carousel opts={{ align: "start", dragFree: true }} className="w-full">
          <CarouselContent className="-ml-4 pb-2">
            {getCatalog({ sort: "created" }, source)
              .items.slice(0, 12)
              .map((value) => (
              <CarouselItem
                key={value.id}
                className="basis-1/2 pl-4 sm:basis-1/3 md:basis-1/4 xl:basis-1/6"
              >
                <PublicationCard item={value} source={source} />
              </CarouselItem>
              ))}
          </CarouselContent>
          <CarouselPrevious className="left-2 hidden border-0 bg-background/85 sm:inline-flex" />
          <CarouselNext className="right-2 hidden border-0 bg-background/85 sm:inline-flex" />
        </Carousel>
      </section>
      <div className="grid items-start gap-6 xl:grid-cols-[2fr_1fr]">
        <section className="flex flex-col gap-4">
          <SectionHeading
            title="Completed Stories"
            href={readerPath("/advanced-search?status=completed", source)}
          />
          {getCatalog(
            { status: "completed" },
            source
          )
            .items.slice(0, 4)
            .map((value) => (
              <PublicationCard
                key={value.id}
                item={value}
                source={source}
                horizontal
              />
            ))}
        </section>
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-bold">Recent Comments</h2>
          <ReaderComments
            resource={`home-${source}`}
            resourceType="feed"
            compact
          />
        </section>
      </div>
    </div>
  )
}
