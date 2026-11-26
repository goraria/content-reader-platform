"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@gorth/primitive/custom/button"
import {
  NativeSelect,
  NativeSelectOption,
} from "@gorth/primitive/default/native-select"
import { ArrowLeft, ArrowRight, BookOpen } from "@gorth/primitive/cores/lucide"
import { PageHeading } from "@/components/reader/page-heading"
import { DemoMangaPage } from "@/components/reader/chapter-page"
import { ReaderComments } from "@/features/reader/comments"
import type { ReaderChapterProps } from "@/features/reader/chapter"
import { readerPath, publicationPath } from "@/lib/reader/navigation"

export function NovelChapter({
  publication,
  chapter,
  chapters,
  edition,
  content,
  source = "gorth",
}: ReaderChapterProps) {
  const router = useRouter()
  const [fontSize, setFontSize] = useState("20")
  const [lineHeight, setLineHeight] = useState("1.9")
  const [font, setFont] = useState("serif")
  const [width, setWidth] = useState("48rem")
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [chapter.id])
  const index = chapters.findIndex((item) => item.id === chapter.id)
  const previous = chapters[index - 1]
  const next = chapters[index + 1]
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeading
        title={`Chương ${chapter.number}: ${chapter.title}`}
        description={`${publication.title} · ${edition.title} · ${chapter.wordCount ?? 0} từ`}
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
      <div className="sticky top-16 z-20 flex flex-wrap items-center gap-2 rounded-lg border bg-background/95 p-3 backdrop-blur">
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
        <NativeSelect
          aria-label="Cỡ chữ"
          value={fontSize}
          onChange={(event) => setFontSize(event.target.value)}
        >
          {[16, 18, 20, 22, 24, 28].map((value) => (
            <NativeSelectOption key={value} value={value}>
              {value}px
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Giãn dòng"
          value={lineHeight}
          onChange={(event) => setLineHeight(event.target.value)}
        >
          {[1.5, 1.7, 1.9, 2.2].map((value) => (
            <NativeSelectOption key={value} value={value}>
              Giãn dòng {value}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Phông chữ"
          value={font}
          onChange={(event) => setFont(event.target.value)}
        >
          <NativeSelectOption value="serif">Serif</NativeSelectOption>
          <NativeSelectOption value="sans-serif">Sans serif</NativeSelectOption>
        </NativeSelect>
        <NativeSelect
          aria-label="Chiều rộng nội dung"
          value={width}
          onChange={(event) => setWidth(event.target.value)}
        >
          <NativeSelectOption value="38rem">Hẹp</NativeSelectOption>
          <NativeSelectOption value="48rem">Vừa</NativeSelectOption>
          <NativeSelectOption value="64rem">Rộng</NativeSelectOption>
        </NativeSelect>
      </div>
      <article
        className="mx-auto flex w-full min-w-0 flex-col gap-6 rounded-lg bg-card p-4 text-card-foreground sm:p-8"
        style={{
          maxWidth: width,
          fontSize: Number(fontSize),
          lineHeight: Number(lineHeight),
          fontFamily: font,
        }}
      >
        <h2 className="text-2xl font-semibold">{chapter.title}</h2>
        {content?.text ? (
          content.text.split(/\n\s*\n/).map((paragraph, position) => (
            <p key={position} className="break-words whitespace-pre-wrap">
              {paragraph}
            </p>
          ))
        ) : (
          <p role="status">Chương này chưa có nội dung được xuất bản.</p>
        )}
        {chapter.contentType === "mixed" &&
          Array.from({ length: chapter.pageCount }, (_, index) => (
            <DemoMangaPage
              key={index}
              title={publication.title}
              chapter={chapter.number}
              page={index + 1}
            />
          ))}
      </article>
      <nav
        aria-label="Chuyển chương"
        className="flex flex-wrap justify-center gap-2"
      >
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
          variant="outline"
          nativeButton={false}
          render={<Link href={publicationPath(publication, source)} />}
        >
          Mục lục
        </Button>
        <Button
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
      </nav>
      <section className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <h2 className="text-xl font-semibold">Bình luận</h2>
        <ReaderComments
          key={chapter.id}
          resource={chapter.id}
          resourceType="chapter"
        />
      </section>
    </div>
  )
}
