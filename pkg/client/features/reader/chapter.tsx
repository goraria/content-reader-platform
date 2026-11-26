"use client"

import { DemoMangaPage } from "@/components/reader/chapter-page"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@gorth/primitive/custom/button"
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@gorth/primitive/custom/tabs"
import {
  NativeSelect,
  NativeSelectOption,
} from "@gorth/primitive/default/native-select"
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Maximize,
  ChevronsUp,
} from "@gorth/primitive/cores/lucide"
import { cn } from "@gorth/primitive/cores/cn"
import { toast } from "@gorth/primitive/custom/toast"
import { PageHeading } from "@/components/reader/page-heading"
import { ReaderComments } from "@/features/reader/comments"
import { useReadingHistory } from "@/hooks/use-reading-history"
import { readerPath, publicationPath } from "@/lib/reader/navigation"
import type { Chapter, Publication } from "@/lib/reader/types"
import type { ReaderSource, getChapter } from "@/services/reader"
import { NovelChapter } from "@/features/reader/novel-chapter"

export type ReaderChapterProps = NonNullable<ReturnType<typeof getChapter>> & {
  source?: ReaderSource
}

export function ReaderChapter(props: ReaderChapterProps) {
  useReadingHistory({
    publicationId: props.publication.id,
    chapterId: props.chapter.id,
    source: props.source ?? "gorth",
  })

  return props.chapter.contentType !== "images" ? (
    <NovelChapter {...props} />
  ) : (
    <ImageChapter {...props} />
  )
}

type ReadingMode = "long-strip" | "single" | "single-rtl" | "double"

function ImageChapter({
  publication,
  chapter,
  chapters,
  source = "gorth",
}: {
  publication: Publication
  chapter: Chapter
  chapters: Chapter[]
  source?: ReaderSource
}) {
  const router = useRouter()
  const [mode, setMode] = useState<ReadingMode>(
    publication.direction === "right_to_left" ? "single-rtl" : "long-strip"
  )
  const [page, setPage] = useState(0)
  const [width, setWidth] = useState("comfortable")
  const [offset, setOffset] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const previous = chapters.find(
    (item) => item.sortOrder === chapter.sortOrder - 1
  )
  const next = chapters.find((item) => item.sortOrder === chapter.sortOrder + 1)
  const spreads = useMemo(() => {
    const result: number[][] = []
    for (let index = 0; index < chapter.pageCount;) {
      const pair = mode === "double" && !(offset && index === 0)
      result.push(
        pair && index + 1 < chapter.pageCount ? [index, index + 1] : [index]
      )
      index += pair ? 2 : 1
    }
    return result
  }, [chapter.pageCount, mode, offset])
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [chapter.id])
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement
      if (
        target.closest(
          "input, textarea, select, button, [contenteditable=true], [role=combobox]"
        )
      )
        return
      if (mode === "long-strip") return
      const forward = mode === "single-rtl" ? "ArrowLeft" : "ArrowRight"
      const backward = mode === "single-rtl" ? "ArrowRight" : "ArrowLeft"
      if (event.key === forward || event.key === backward) {
        event.preventDefault()
        setPage((current) =>
          Math.min(
            spreads.length - 1,
            Math.max(0, current + (event.key === forward ? 1 : -1))
          )
        )
      }
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [mode, spreads.length])
  const visiblePages = mode === "long-strip" ? spreads.flat() : spreads[page]
  return (
    <div className="flex flex-col gap-5">
      <PageHeading
        title={`Chương ${chapter.number}: ${chapter.title}`}
        description={`${publication.title} · ${chapter.group.name}`}
        action={
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={publicationPath(publication, source)} />}
          >
            <BookOpen />
            Thông tin truyện
          </Button>
        }
      />
      <div className="sticky top-16 z-30 flex flex-wrap items-center gap-2 rounded-lg border bg-background/95 p-3 backdrop-blur">
        <Button
          variant="outline"
          size="icon"
          aria-label="Chương trước"
          disabled={!previous}
          nativeButton={false}
          render={
            <Link
              href={readerPath(
                `/chapter/${previous?.id ?? chapter.id}`,
                source
              )}
            />
          }
        >
          <ArrowLeft />
        </Button>
        <NativeSelect
          aria-label="Chọn chương"
          value={chapter.id}
          onChange={(event) =>
            router.push(readerPath(`/chapter/${event.target.value}`, source))
          }
        >
          {chapters.map((item) => (
            <NativeSelectOption key={item.id} value={item.id}>
              Chương {item.number}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button
          variant="outline"
          size="icon"
          aria-label="Chương sau"
          disabled={!next}
          nativeButton={false}
          render={
            <Link
              href={readerPath(`/chapter/${next?.id ?? chapter.id}`, source)}
            />
          }
        >
          <ArrowRight />
        </Button>
        <NativeSelect
          aria-label="Chế độ đọc"
          value={mode}
          onChange={(event) => {
            setMode(event.target.value as ReadingMode)
            setPage(0)
          }}
        >
          <NativeSelectOption value="long-strip">Cuộn dài</NativeSelectOption>
          <NativeSelectOption value="single">Một trang</NativeSelectOption>
          <NativeSelectOption value="single-rtl">
            Một trang · phải sang trái
          </NativeSelectOption>
          <NativeSelectOption value="double">Hai trang</NativeSelectOption>
        </NativeSelect>
        <NativeSelect
          aria-label="Chiều rộng trang đọc"
          value={width}
          onChange={(event) => setWidth(event.target.value)}
        >
          <NativeSelectOption value="comfortable">Vừa khung</NativeSelectOption>
          <NativeSelectOption value="wide">Toàn chiều ngang</NativeSelectOption>
          <NativeSelectOption value="narrow">Thu gọn</NativeSelectOption>
        </NativeSelect>
        {mode === "double" && (
          <Button
            variant={offset ? "default" : "outline"}
            aria-pressed={offset}
            onClick={() => {
              setOffset(!offset)
              setPage(0)
            }}
          >
            Trang bìa riêng
          </Button>
        )}
        <Button
          className="ml-auto"
          variant="ghost"
          size="icon"
          aria-label="Toàn màn hình"
          onClick={async () => {
            try {
              if (document.fullscreenElement) await document.exitFullscreen()
              else await stage.current?.requestFullscreen()
            } catch {
              toast.add({
                type: "error",
                description: "Trình duyệt không hỗ trợ toàn màn hình",
              })
            }
          }}
        >
          <Maximize />
        </Button>
      </div>
      <div
        ref={stage}
        className={cn(
          "mx-auto w-full overflow-auto rounded-lg bg-background",
          width === "comfortable" &&
            (mode === "double" ? "max-w-6xl" : "max-w-3xl"),
          width === "narrow" && "max-w-lg"
        )}
      >
        <div className={cn("grid gap-2", mode === "double" && "grid-cols-2")}>
          {visiblePages.map((index) => (
            <div key={index} className="relative">
              <DemoMangaPage
                page={index + 1}
                title={publication.title}
                chapter={chapter.number}
              />
            </div>
          ))}
        </div>
      </div>
      {mode !== "long-strip" && (
        <nav
          aria-label="Trang truyện"
          className="flex items-center justify-center gap-3"
        >
          <Button
            variant="outline"
            disabled={page === 0}
            onClick={() => setPage(Math.max(0, page - 1))}
          >
            <ArrowLeft />
            Trang trước
          </Button>
          <span className="text-sm">
            {visiblePages.map((value) => value + 1).join("–")} /{" "}
            {chapter.pageCount}
          </span>
          <Button
            variant="outline"
            disabled={page === spreads.length - 1}
            onClick={() => setPage(Math.min(spreads.length - 1, page + 1))}
          >
            Trang sau
            <ArrowRight />
          </Button>
        </nav>
      )}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button
          variant="outline"
          disabled={!previous}
          nativeButton={false}
          render={
            <Link
              href={readerPath(
                `/chapter/${previous?.id ?? chapter.id}`,
                source
              )}
            />
          }
        >
          <ArrowLeft />
          Chương trước
        </Button>
        <Button
          nativeButton={false}
          render={<Link href={publicationPath(publication, source)} />}
        >
          Danh sách chương
        </Button>
        <Button
          variant="outline"
          disabled={!next}
          nativeButton={false}
          render={
            <Link
              href={readerPath(`/chapter/${next?.id ?? chapter.id}`, source)}
            />
          }
        >
          Chương sau
          <ArrowRight />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Về đầu trang"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <ChevronsUp />
        </Button>
      </div>
      <Tabs defaultValue="comments">
        <TabsList>
          <TabsTrigger value="comments">Bình luận</TabsTrigger>
          <TabsTrigger value="info">Thông tin chương</TabsTrigger>
        </TabsList>
        <TabsContent value="comments" className="mt-4">
          <ReaderComments
            key={chapter.id}
            resource={chapter.id}
            resourceType="chapter"
          />
        </TabsContent>
        <TabsContent
          value="info"
          className="py-6 text-sm text-muted-foreground"
        >
          Tập {chapter.volume} · {chapter.pageCount} trang ·{" "}
          {chapter.languageCode.toUpperCase()} · {chapter.group.name}
        </TabsContent>
      </Tabs>
    </div>
  )
}
