"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@gorth/primitive/custom/button"
import { Badge } from "@gorth/primitive/custom/badge"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@gorth/primitive/default/card"
import { Input } from "@gorth/primitive/default/input"
import { PageHeading } from "@/components/reader/page-heading"
import { publicationPath } from "@/lib/reader/navigation"
import {
  getNovelCharacters,
  getNovelGlossary,
  type ReaderSource,
} from "@/services/reader"
import type { Publication } from "@/lib/reader/types"

export function NovelReference({
  story,
  section,
  source = "gorth",
}: {
  story: Publication
  section: "characters" | "glossary"
  source?: ReaderSource
}) {
  const [query, setQuery] = useState("")
  const [revealed, setRevealed] = useState<string[]>([])
  const characters = section === "characters"
  const records = characters
    ? getNovelCharacters(story).map((item) => ({
        id: item.id,
        name: item.name,
        text: item.description,
        aliases: item.aliases,
        spoiler: item.firstAppearanceChapterId,
      }))
    : getNovelGlossary(story).map((item) => ({
        id: item.id,
        name: item.term,
        text: item.definition,
        aliases: item.aliases,
        spoiler: item.spoilerChapterId,
      }))
  const visible = records.filter((item) =>
    [item.name, ...item.aliases]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase())
  )
  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        title={characters ? "Nhân vật" : "Thuật ngữ"}
        description={story.title}
        action={
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={publicationPath(story, source)} />}
          >
            Thông tin truyện
          </Button>
        }
      />
      <Input
        aria-label="Tìm kiếm"
        placeholder={characters ? "Tìm nhân vật..." : "Tìm thuật ngữ..."}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {visible.map((item) => (
          <Card key={item.id}>
            <CardHeader>
              <CardTitle>{item.name}</CardTitle>
              <div className="flex flex-wrap gap-2">
                {item.aliases.map((alias) => (
                  <Badge variant="secondary" key={alias}>
                    {alias}
                  </Badge>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              {item.spoiler && !revealed.includes(item.id) ? (
                <div className="flex flex-col gap-3">
                  <p className="text-sm text-muted-foreground">
                    Nội dung này có thể tiết lộ tình tiết truyện.
                  </p>
                  <Button
                    variant="outline"
                    className="self-start"
                    onClick={() => setRevealed([...revealed, item.id])}
                  >
                    Hiển thị nội dung
                  </Button>
                </div>
              ) : (
                <p className="text-sm leading-7 text-muted-foreground">
                  {item.text}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
      {!visible.length && (
        <p className="py-10 text-center text-muted-foreground">
          Không có kết quả phù hợp.
        </p>
      )}
    </div>
  )
}
