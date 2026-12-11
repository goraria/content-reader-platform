"use client"
import { useState } from "react"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card"
import { useReaderQuery } from "@/queries/reader"
import { ReaderState } from "@/components/reader/state"
export function NovelReference({
  storyId,
  section,
}: {
  storyId: string
  section: "characters" | "glossary"
}) {
  const [page, setPage] = useState(1),
    q = useReaderQuery<{
      data: {
        id: string
        name: string
        description: string
        spoilerChapterId: string | null
      }[]
    }>(
      "/reader/story/" +
        storyId +
        "/reference/" +
        (section === "characters" ? "character" : "glossary"),
      { page }
    ),
    [spoilers, setSpoilers] = useState(false)
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">
        {section === "characters" ? "Nhân vật" : "Thuật ngữ"}
      </h1>
      <Button
        variant="outline"
        aria-pressed={spoilers}
        onClick={() => setSpoilers((v) => !v)}
      >
        {spoilers ? "Ẩn" : "Hiện"} thông tin spoiler
      </Button>
      <ReaderState
        loading={q.isLoading}
        error={q.isError}
        retry={() => void q.refetch()}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {q.data?.data.map((v) => (
          <Card key={v.id}>
            <CardHeader>
              <CardTitle>{v.name}</CardTitle>
            </CardHeader>
            <CardContent className="whitespace-pre-wrap">
              {v.spoilerChapterId && !spoilers
                ? "Nội dung có spoiler."
                : v.description}
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          disabled={page === 1}
          onClick={() => setPage((p) => p - 1)}
        >
          Trang trước
        </Button>
        <Button
          variant="outline"
          disabled={(q.data?.data.length ?? 0) < 50}
          onClick={() => setPage((p) => p + 1)}
        >
          Trang sau
        </Button>
      </div>
    </section>
  )
}
