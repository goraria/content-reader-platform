"use client"
import Link from "next/link"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@gorth-com/primitive/default/carousel"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card"
import {
  PublicationCard,
  PublicationCover,
  PublicationGrid,
} from "@/components/reader/publication-card"
import { ReaderState } from "@/components/reader/state"
import { useReaderQuery, type ReaderSource } from "@/queries/reader"
import { publicationPath } from "@/utils/reader-navigation"
import type { ReaderCatalogData } from "@/utils/reader-types"
import { useResourceCommentsQuery } from "@/queries/resource-interactions"
import { useAuth } from "@/hooks/use-auth"
export function ReaderHome({ source = "gorth" }: { source?: ReaderSource }) {
  const query = useReaderQuery<ReaderCatalogData>("/reader/catalog", {
    sort: "latest",
  })
  const items = query.data?.items ?? []
  return (
    <div className="flex flex-col gap-8">
      <ReaderState
        loading={query.isLoading}
        error={query.isError}
        retry={() => void query.refetch()}
      />
      {items.length > 0 && (
        <Carousel opts={{ loop: items.length > 1 }} aria-label="Truyện nổi bật">
          <CarouselContent>
            {items.slice(0, 6).map((item) => (
              <CarouselItem key={item.id}>
                <Card className="relative overflow-hidden">
                  <PublicationCover
                    item={item}
                    className="absolute inset-0 size-full opacity-15"
                  />
                  <CardContent className="relative grid items-center gap-6 md:grid-cols-[10rem_minmax(0,1fr)]">
                    <PublicationCover item={item} className="hidden md:flex" />
                    <div className="flex min-h-52 flex-col justify-center gap-4">
                      <h2 className="text-3xl font-bold tracking-tight">
                        {item.title}
                      </h2>
                      {item.description && (
                        <p className="line-clamp-3 text-muted-foreground">
                          {item.description}
                        </p>
                      )}
                      <Button
                        className="self-start"
                        nativeButton={false}
                        render={<Link href={publicationPath(item, source)} />}
                      >
                        Xem truyện
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="left-3" />
          <CarouselNext className="right-3" />
        </Carousel>
      )}
      <nav
        aria-label="Khám phá truyện"
        className="flex flex-wrap gap-4 text-sm"
      >
        <Link href="/manga">Truyện tranh</Link>
        <Link href="/novel">Tiểu thuyết</Link>
        <Link href="/latest">Chương mới</Link>
        <Link href="/studio">Bàn xuất bản</Link>
        <Link href="/my-library">Thư viện của tôi</Link>
      </nav>
      {items.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold">Mới cập nhật</h2>
          <Carousel opts={{ align: "start" }} aria-label="Truyện mới cập nhật">
            <CarouselContent>
              {items.map((item) => (
                <CarouselItem
                  key={item.id}
                  className="basis-1/2 sm:basis-1/3 lg:basis-1/5"
                >
                  <PublicationCard item={item} source={source} />
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="left-2" />
            <CarouselNext className="right-2" />
          </Carousel>
        </section>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-[2fr_1fr]">
        <section className="flex flex-col gap-4">
          <h1 className="text-2xl font-bold">Khám phá GorDex</h1>
          <PublicationGrid items={items} source={source} />
          {query.isSuccess && !items.length && (
            <p>Chưa có truyện được xuất bản.</p>
          )}
        </section>
        <Card>
          <CardHeader>
            <CardTitle>Bình luận gần đây</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {items[0] && (
              <RecentStoryComments
                id={items[0].id}
                title={items[0].title}
                href={publicationPath(items[0], source)}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function RecentStoryComments({
  id,
  title,
  href,
}: {
  id: string
  title: string
  href: string
}) {
  const auth = useAuth()
  const comments = useResourceCommentsQuery({
    resourceId: id,
    resourceType: "story",
    limit: 5,
  })
  return (
    <>
      <Link href={href} className="font-medium hover:underline">
        {title}
      </Link>
      {!auth.authenticated ? (
        <p className="text-sm text-muted-foreground">
          Đăng nhập để xem bình luận.
        </p>
      ) : (
        <>
          <ReaderState
            loading={comments.isLoading}
            error={comments.isError}
            retry={() => void comments.refetch()}
          />
          {comments.data?.data.map((comment) => (
            <div key={comment.id} className="flex flex-col gap-1 text-sm">
              <span className="font-medium">{comment.author.name}</span>
              <p className="line-clamp-2 text-muted-foreground">
                {comment.content}
              </p>
            </div>
          ))}
          {comments.data?.data.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Truyện này chưa có bình luận.
            </p>
          )}
        </>
      )}
    </>
  )
}
