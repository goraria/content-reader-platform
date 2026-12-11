"use client"
import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/hooks/use-auth"
import { Button } from "@gorth-com/primitive/custom/button"
import { BookOpen } from "@gorth-com/primitive/cores/lucide"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@gorth-com/primitive/custom/tabs"
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@gorth-com/primitive/default/popover"
import { Input } from "@gorth-com/primitive/default/input"
import { useReaderQuery } from "@/queries/reader"
import type { ChapterData } from "@/utils/reader-types"
import { ReaderState } from "@/components/reader/state"
import { PageHeading } from "@/components/reader/page-heading"
import { MangaPage } from "@/components/reader/manga-page"
import { useReaderPreference } from "@/hooks/use-reader-preference"
import { useReaderProgress } from "@/hooks/use-reader-progress"
import { ReaderComments } from "@/features/reader/comments"
import { readerReadingPercent } from "@/utils/reader-progress"
import { isNovel } from "@/utils/reader-types"
export type ReaderChapterProps = ChapterData
export function ReaderChapter({ id }: { id: string }) {
  const auth = useAuth(),
    q = useReaderQuery<{ data: ChapterData }>("/reader/chapter/" + id)
  return (
    <>
      <ReaderState
        loading={q.isLoading}
        error={q.isError}
        retry={() => void q.refetch()}
      />
      {q.data && (
        <ChapterView
          key={id + ":" + (auth.account?.id ?? "guest")}
          data={q.data.data}
        />
      )}
    </>
  )
}
function ChapterView({ data }: { data: ChapterData }) {
  const { publication, chapter, pages, content, neighbors } = data,
    router = useRouter(),
    preference = useReaderPreference(),
    [page, setPage] = useState(1),
    [anchor, setAnchor] = useState("p-0"),
    [jump, setJump] = useState(""),
    article = useRef<HTMLElement>(null),
    restored = useRef(false),
    mode =
      chapter.contentType === "mixed"
        ? "long-strip"
        : preference.values.imageMode,
    progress = useReaderProgress(
      publication.id,
      chapter.id,
      chapter.contentType === "images"
        ? {
            pageNumber: page,
            progressPercent: Math.round(
              (page / Math.max(1, pages.length)) * 100
            ),
          }
        : {
            anchor,
            ...(chapter.contentType === "mixed" ? { pageNumber: page } : {}),
            progressPercent: readerReadingPercent(
              chapter.contentType,
              anchor,
              page,
              content?.text?.split(/\n\s*\n/).length ?? 1,
              pages.length
            ),
          }
    )
  const previous = neighbors.find((n) => n.direction === "previous"),
    next = neighbors.find((n) => n.direction === "next"),
    visible =
      mode === "long-strip"
        ? pages
        : pages.slice(
            Math.max(0, page - 1),
            page - 1 + (mode === "double" ? 2 : 1)
          ),
    onVisible = useCallback(
      (n: number) => {
        if (mode === "long-strip") {
          setPage(n)
          if (chapter.contentType === "mixed") setAnchor("page-" + n)
        }
      },
      [mode, chapter.contentType]
    )
  useEffect(() => {
    if (restored.current || !progress.resume) return
    const resume = progress.resume as {
      chapterId?: string
      chapter?: string
      pageNumber?: number | null
      anchor?: string | null
    }
    if ((resume.chapterId ?? resume.chapter) !== chapter.id) return
    const frame = requestAnimationFrame(() => {
      if (restored.current) return
      restored.current = true
      if (resume.pageNumber) {
        setPage(Math.max(1, Math.min(pages.length, resume.pageNumber)))
        if (mode === "long-strip")
          document.getElementById("page-" + resume.pageNumber)?.scrollIntoView()
      }
      if (resume.anchor)
        document.getElementById(resume.anchor)?.scrollIntoView()
    })
    return () => cancelAnimationFrame(frame)
  }, [progress.resume, chapter.id, pages.length, mode])
  useEffect(() => {
    const paragraphs = article.current?.querySelectorAll("p[id]")
    if (!paragraphs) return
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.find((e) => e.isIntersecting)
        if (entry) setAnchor(entry.target.id)
      },
      { threshold: 0.5 }
    )
    paragraphs.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [chapter.id])
  useEffect(() => {
    if (preference.values.dataSaver || mode === "long-strip") return
    const loaded = pages.slice(page, page + 2).map((p) => {
      const img = new Image()
      img.src = p.url
      return img
    })
    return () => loaded.forEach((img) => img.removeAttribute("src"))
  }, [page, pages, mode, preference.values.dataSaver])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        (e.target as HTMLElement).closest(
          "input,textarea,select,button,[contenteditable=true]"
        ) ||
        mode === "long-strip" ||
        chapter.contentType !== "images"
      )
        return
      const forward = mode === "single-rtl" ? "ArrowLeft" : "ArrowRight",
        backward = mode === "single-rtl" ? "ArrowRight" : "ArrowLeft"
      if (e.key === forward || e.key === backward) {
        e.preventDefault()
        restored.current = true
        setPage((v) =>
          Math.max(
            1,
            Math.min(
              pages.length,
              v + (e.key === forward ? 1 : -1) * (mode === "double" ? 2 : 1)
            )
          )
        )
      }
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [mode, pages.length, chapter.contentType])
  const novel = isNovel(publication.type) && chapter.contentType !== "images"
  const heading = `Chương ${chapter.number}: ${chapter.title}`
  const publicationHref = "/info?story=" + publication.id
  return (
    <section className="min-w-0 space-y-6">
      {novel ? (
        <PageHeading
          title={heading}
          description={[
            publication.title,
            data.edition.title,
            chapter.wordCount > 0 && `${chapter.wordCount} từ`,
          ]
            .filter(Boolean)
            .join(" · ")}
          action={
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href={publicationHref} />}
            >
              <BookOpen />
              Thông tin truyện
            </Button>
          }
        />
      ) : (
        <div>
          <Link
            href={publicationHref}
            className="text-sm text-muted-foreground"
          >
            {publication.title}
          </Link>
          <h1 className="text-2xl font-bold">{heading}</h1>
          <p className="text-sm text-muted-foreground">
            {data.edition.title} · {chapter.languageCode} · {chapter.sourceNote}
          </p>
        </div>
      )}
      <div className="sticky top-16 z-20 flex flex-wrap items-center gap-2 rounded-lg border bg-background/95 p-3 backdrop-blur">
        {previous && <Link href={"/chapter/" + previous.id}>Chương trước</Link>}
        {next && <Link href={"/chapter/" + next.id}>Chương sau</Link>}
        {chapter.contentType === "images" ? (
          <>
            <select
              aria-label="Chế độ đọc"
              className="h-9 rounded-md border bg-background px-2"
              value={mode}
              onChange={(e) =>
                preference.change({ imageMode: e.target.value as typeof mode })
              }
            >
              {["long-strip", "single", "single-rtl", "double"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <Button
              variant="outline"
              disabled={page <= 1}
              onClick={() => {
                restored.current = true
                if (mode === "long-strip")
                  document
                    .getElementById("page-" + Math.max(1, page - 1))
                    ?.scrollIntoView()
                setPage((v) => Math.max(1, v - 1))
              }}
            >
              Trang trước
            </Button>
            <Input
              aria-label="Đến trang"
              type="number"
              className="w-24"
              min={1}
              max={pages.length}
              value={jump}
              placeholder={String(page)}
              onChange={(e) => setJump(e.target.value)}
            />
            <Button
              variant="outline"
              onClick={() => {
                const n = Number(jump)
                if (Number.isInteger(n) && n >= 1 && n <= pages.length) {
                  restored.current = true
                  setPage(n)
                  if (mode === "long-strip")
                    document.getElementById("page-" + n)?.scrollIntoView()
                }
              }}
            >
              Đến trang
            </Button>
            <Button
              variant="outline"
              disabled={page >= pages.length}
              onClick={() => {
                restored.current = true
                if (mode === "long-strip")
                  document
                    .getElementById("page-" + Math.min(pages.length, page + 1))
                    ?.scrollIntoView()
                setPage((v) => Math.min(pages.length, v + 1))
              }}
            >
              Trang sau
            </Button>
            <span className="text-sm">
              {page}/{pages.length}
            </span>
          </>
        ) : (
          <Popover>
            <PopoverTrigger render={<Button variant="outline" />}>
              Cài đặt văn bản
            </PopoverTrigger>
            <PopoverContent align="start" className="grid w-64 gap-3">
              <PopoverHeader>
                <PopoverTitle>Cài đặt văn bản</PopoverTitle>
              </PopoverHeader>
              <select
                aria-label="Cỡ chữ"
                value={preference.values.fontSize}
                onChange={(e) =>
                  preference.change({ fontSize: Number(e.target.value) })
                }
                className="h-9 rounded-md border bg-background px-2"
              >
                {[16, 18, 20, 22, 24, 28, 32].map((v) => (
                  <option key={v} value={v}>
                    {v}px
                  </option>
                ))}
              </select>
              <select
                aria-label="Giãn dòng"
                value={preference.values.lineHeight}
                onChange={(e) =>
                  preference.change({ lineHeight: Number(e.target.value) })
                }
                className="h-9 rounded-md border bg-background px-2"
              >
                {[1.5, 1.7, 1.9, 2.2, 2.5].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
              <select
                aria-label="Phông chữ"
                value={preference.values.font}
                onChange={(e) =>
                  preference.change({
                    font: e.target.value as "serif" | "sans-serif",
                  })
                }
                className="h-9 rounded-md border bg-background px-2"
              >
                <option>serif</option>
                <option>sans-serif</option>
              </select>
              <select
                aria-label="Độ rộng trang đọc"
                value={preference.values.width}
                onChange={(e) =>
                  preference.change({
                    width: e.target.value as "38rem" | "48rem" | "64rem",
                  })
                }
                className="h-9 rounded-md border bg-background px-2"
              >
                <option value="38rem">Hẹp</option>
                <option value="48rem">Vừa</option>
                <option value="64rem">Rộng</option>
              </select>
            </PopoverContent>
          </Popover>
        )}
        <Button
          disabled={preference.busy}
          variant="outline"
          onClick={() => void preference.save()}
        >
          Lưu cài đặt
        </Button>
        <span className="text-xs text-muted-foreground">
          {progress.saving ? "Đang lưu vị trí…" : "Tự lưu vị trí đọc"}
        </span>
      </div>
      {(progress.error || preference.error) && (
        <div role="alert" className="rounded-lg border p-4">
          <p>{progress.error ?? preference.error}</p>
          <Button
            variant="outline"
            onClick={() => {
              void progress.retry()
              void preference.reload()
            }}
          >
            Tải lại dữ liệu đã lưu
          </Button>
        </div>
      )}
      {chapter.contentType !== "images" && (
        <article
          ref={article}
          className="mx-auto flex flex-col gap-6 break-words rounded-lg bg-card px-6 py-10 text-card-foreground"
          style={{
            maxWidth: preference.values.width,
            fontSize: preference.values.fontSize,
            lineHeight: preference.values.lineHeight,
            fontFamily: preference.values.font,
          }}
        >
          {content?.text ? (
            content.text.split(/\n\s*\n/).map((text, i) => (
              <p
                id={"p-" + i}
                key={i}
                className="scroll-mt-40 whitespace-pre-wrap"
              >
                {text}
              </p>
            ))
          ) : (
            <p>Chưa có văn bản được xuất bản.</p>
          )}
        </article>
      )}
      {chapter.contentType !== "text" && (
        <div
          className={
            "mx-auto max-w-5xl " +
            (mode === "double" ? "grid grid-cols-2" : "space-y-2")
          }
        >
          {visible.map((p, i) => (
            <MangaPage
              key={p.id}
              page={p}
              eager={mode !== "long-strip" || i === 0}
              onVisible={onVisible}
            />
          ))}
        </div>
      )}
      <div className="flex justify-between">
        {previous ? (
          <Button
            variant="outline"
            onClick={() => router.push("/chapter/" + previous.id)}
          >
            Chương trước
          </Button>
        ) : (
          <span />
        )}
        {next && (
          <Button onClick={() => router.push("/chapter/" + next.id)}>
            Chương sau
          </Button>
        )}
      </div>
      {novel ? (
        <ReaderComments resource={chapter.id} resourceType="chapter" />
      ) : (
        <Tabs defaultValue="comments">
          <TabsList>
            <TabsTrigger value="comments">Bình luận</TabsTrigger>
            <TabsTrigger value="info">Thông tin chương</TabsTrigger>
          </TabsList>
          <TabsContent value="comments">
            <ReaderComments resource={chapter.id} resourceType="chapter" />
          </TabsContent>
          <TabsContent value="info">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt>Truyện</dt>
              <dd>
                <Link href={`/info?story=${publication.id}`}>
                  {publication.title}
                </Link>
              </dd>
              <dt>Chương</dt>
              <dd>
                {chapter.number} · {chapter.title}
              </dd>
              {data.edition && (
                <>
                  <dt>Phiên bản</dt>
                  <dd>{data.edition.title}</dd>
                </>
              )}
              <dt>Ngôn ngữ</dt>
              <dd>{chapter.languageCode}</dd>
              {chapter.sourceNote && (
                <>
                  <dt>Nguồn</dt>
                  <dd>{chapter.sourceNote}</dd>
                </>
              )}
            </dl>
          </TabsContent>
        </Tabs>
      )}
    </section>
  )
}
