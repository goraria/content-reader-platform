"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@gorth/primitive/custom/button"
import { Badge } from "@gorth/primitive/custom/badge"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@gorth/primitive/custom/tabs"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@gorth/primitive/default/card"
import {
  NativeSelect,
  NativeSelectOption,
} from "@gorth/primitive/default/native-select"
import { Input } from "@gorth/primitive/default/input"
import {
  BookOpen,
  Bookmark,
  Flag,
  Star,
  Eye,
  Share2,
  UserPlus,
  ChevronLeft,
  ChevronRight,
} from "@gorth/primitive/cores/lucide"
import { toast } from "@gorth/primitive/custom/toast"
import {
  getChapters,
  getEditions,
  getNovelManuscript,
  getPublications,
  type ReaderSource,
} from "@/services/reader"
import {
  PublicationCover,
  PublicationGrid,
} from "@/components/reader/publication-card"
import { ReaderComments } from "@/features/reader/comments"
import { AuthRequiredDialog } from "@/components/auth-required-dialog"
import { useAuth } from "@/hooks/use-auth"
import { readerPath } from "@/lib/reader/navigation"
import {
  useReaderLibrary,
  libraryCategories,
  type LibraryCategory,
} from "@/hooks/use-reader-library"
import { isNovel, type Publication } from "@/lib/reader/types"
import {
  useResourceInteractionMutation,
  useResourceInteractionStateQuery,
  useResourceInteractionSummaryQuery,
} from "@/services/resource-interactions"

export const categoryLabels = {
  reading: "Reading",
  planned: "Plan to read",
  completed: "Completed",
  on_hold: "On hold",
  dropped: "Dropped",
  rereading: "Rereading",
}

export function ReaderPublication({
  item,
  source = "gorth",
  initialEditionId,
}: {
  item: Publication
  source?: ReaderSource
  initialEditionId?: string
}) {
  const auth = useAuth()
  const { entries, save, remove } = useReaderLibrary()
  const history = useReaderLibrary("history")
  const entry = entries.find(
    (value) => value.id === item.id && value.source === source
  )
  const recordedChapter = history.entries.find(
    (value) => value.id === item.id && value.source === source
  )?.chapter
  const [expanded, setExpanded] = useState(false)
  const [filter, setFilter] = useState("")
  const editions = getEditions(item)
  const [editionId, setEditionId] = useState(
    initialEditionId ?? editions.find((value) => value.isPrimary)!.id
  )
  const [volume, setVolume] = useState("")
  const [descending, setDescending] = useState(true)
  const [page, setPage] = useState(1)
  const [authDialogOpen, setAuthDialogOpen] = useState(false)
  const [returnTo, setReturnTo] = useState("/")
  const resourceTarget = { resourceId: item.id, resourceType: item.type }
  const interactionSummary = useResourceInteractionSummaryQuery(resourceTarget)
  const interactionState = useResourceInteractionStateQuery({
    ...resourceTarget,
    enabled: auth.authenticated,
  })
  const [mutateInteraction, interactionMutation] = useResourceInteractionMutation()
  const chapters = getChapters(item, editionId)
  const lastChapter = chapters.find((value) => value.id === recordedChapter)?.id
  const manuscript = getNovelManuscript(item, editionId)
  const filtered = chapters.filter(
    (chapter) =>
      (!volume || chapter.volume === volume) &&
      `${chapter.number} ${chapter.title}`
        .toLowerCase()
        .includes(filter.toLowerCase())
  )
  if (descending) filtered.reverse()
  const totalPages = Math.max(1, Math.ceil(filtered.length / 12))
  const currentPage = Math.min(page, totalPages)
  function requireAccount() {
    if (auth.authenticated) return true
    setReturnTo(`${window.location.pathname}${window.location.search}`)
    setAuthDialogOpen(true)
    return false
  }
  async function toggleSaved() {
    if (!requireAccount()) return
    const bookmarked = interactionState.data?.saves.includes("bookmark") ?? false
    try {
      await mutateInteraction({
        ...resourceTarget,
        action: "bookmark",
        method: bookmarked ? "DELETE" : "PUT",
        body: {},
      }).unwrap()
      const success = bookmarked
        ? remove(item.id, source)
        : save(item.id, source, "planned")
      if (!success) {
        toast.add({ type: "error", description: "Unable to update the local library." })
      }
    } catch {
      // The shared caller renders the API error.
    }
  }
  function mutateProtected(
    action: "follow" | "rating" | "share" | "report",
    method: "POST" | "PUT" | "DELETE",
    body?: unknown,
  ) {
    if (!requireAccount()) return
    void mutateInteraction({ ...resourceTarget, action, method, body })
      .unwrap()
      .catch(() => undefined)
  }
  return (
    <div className="flex flex-col gap-6">
      <div className="relative h-[384px] max-h-[384px] overflow-hidden rounded-2xl bg-muted">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-15"
          style={{
            background: `linear-gradient(120deg, ${item.cover.from}, ${item.cover.to})`,
          }}
        />
        <div className="relative z-10 h-full p-6">
          <div className="grid h-full min-h-0 w-full gap-6 md:grid-cols-[auto_minmax(0,1fr)]">
            <PublicationCover
              item={item}
              className="mx-auto h-full w-auto max-w-full md:mx-0"
            />
            <div className="flex h-full min-h-0 min-w-0 max-w-3xl flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <Badge>{item.type}</Badge>
              <Badge variant="outline">{item.status}</Badge>
              <Badge variant="secondary">{item.rating}</Badge>
            </div>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-4">
            <h1 className="line-clamp-2 text-3xl font-bold tracking-tight lg:text-4xl">
              {item.title}
            </h1>
            <p className="text-sm text-muted-foreground">
              {item.alternativeTitles.join(" · ")}
            </p>
            <div className="flex flex-wrap gap-2">
              {item.authors.map((author) => (
                <Link
                  key={author.id}
                  href={`/author/${author.slug}`}
                  className="text-sm text-primary hover:underline"
                >
                  {author.name}
                </Link>
              ))}
            </div>
            <div className="flex flex-wrap gap-4 text-sm">
              <span className="flex items-center gap-1">
                <Star className="size-4 text-primary" />
                {interactionSummary.data?.resource
                  ? Number(interactionSummary.data.rating.averageRating).toFixed(1)
                  : item.stats.rating}
              </span>
              <span className="flex items-center gap-1">
                <Eye className="size-4" />
                {item.stats.views.toLocaleString("en-US")}
              </span>
              <span className="flex items-center gap-1">
                <BookOpen className="size-4" />
                {item.chapterCount} chapters
              </span>
            </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {item.genres.map((tag) => (
                <Link key={tag} href={`/tag/${encodeURIComponent(tag)}`}>
                  <Badge variant="secondary">{tag}</Badge>
                </Link>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                nativeButton={false}
                render={
                  <Link
                    href={readerPath(
                      `/chapter/${lastChapter ?? chapters[0].id}`,
                      source
                    )}
                  />
                }
              >
                <BookOpen />
                {lastChapter ? "Continue reading" : "Read from the beginning"}
              </Button>
              <Button
                variant={interactionState.data?.saves.includes("bookmark") ? "default" : "outline"}
                disabled={interactionMutation.isLoading}
                onClick={() => void toggleSaved()}
              >
                <Bookmark />
                {interactionState.data?.saves.includes("bookmark") ? "Saved" : "Add to library"}
              </Button>
              <Button
                variant={interactionState.data?.followed ? "default" : "outline"}
                disabled={interactionMutation.isLoading}
                onClick={() =>
                  mutateProtected(
                    "follow",
                    interactionState.data?.followed ? "DELETE" : "PUT",
                    interactionState.data?.followed
                      ? undefined
                      : { notificationLevel: "personalized" },
                  )
                }
              >
                <UserPlus />
                {interactionState.data?.followed ? "Following" : "Follow"}
              </Button>
              <NativeSelect
                aria-label="Rate publication"
                value={String(interactionState.data?.rating ?? "")}
                disabled={interactionMutation.isLoading}
                onChange={(event) => {
                  const value = Number(event.target.value)
                  if (value) mutateProtected("rating", "PUT", { value })
                }}
              >
                <NativeSelectOption value="">Rate</NativeSelectOption>
                {[1, 2, 3, 4, 5].map((value) => (
                  <NativeSelectOption key={value} value={String(value)}>
                    {value} star{value === 1 ? "" : "s"}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <Button
                variant="outline"
                size="icon"
                aria-label="Copy link"
                disabled={interactionMutation.isLoading}
                onClick={() => {
                  if (!requireAccount()) return
                  mutateProtected("share", "POST", {
                    channel: "link",
                    destination: window.location.href,
                  })
                  void navigator.clipboard.writeText(window.location.href)
                }}
              >
                <Share2 />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Report publication"
                disabled={interactionMutation.isLoading}
                onClick={() => {
                  if (!requireAccount()) return
                  const reason = window.prompt("Reason for reporting this publication?")?.trim()
                  if (reason) mutateProtected("report", "POST", { reason })
                }}
              >
                <Flag />
              </Button>
            </div>
            {entry && (
              <NativeSelect
                aria-label="Reading status"
                value={entry.category}
                onChange={(event) => {
                  if (
                    !save(
                      item.id,
                      source,
                      event.target.value as LibraryCategory
                    )
                  )
                    toast.add({ type: "error", description: "Unable to save" })
                }}
              >
                {libraryCategories.map((category) => (
                  <NativeSelectOption key={category} value={category}>
                    {categoryLabels[category]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
            </div>
          </div>
        </div>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Tabs defaultValue="chapters" className="min-w-0 lg:col-span-2">
          <TabsList className="mb-4 h-auto flex-wrap">
            <TabsTrigger value="chapters">Chapters</TabsTrigger>
            <TabsTrigger value="comments">Comments</TabsTrigger>
            <TabsTrigger value="recommendations">
              You may also like
            </TabsTrigger>
          </TabsList>
          <TabsContent value="chapters" className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <Input
                className="min-w-40 flex-1"
                aria-label="Search chapters"
                placeholder="Search chapters..."
                value={filter}
                onChange={(event) => {
                  setFilter(event.target.value)
                  setPage(1)
                }}
              />
              <NativeSelect
                aria-label="Volume"
                value={volume}
                onChange={(event) => {
                  setVolume(event.target.value)
                  setPage(1)
                }}
              >
                <NativeSelectOption value="">All volumes</NativeSelectOption>
                {[...new Set(chapters.map((chapter) => chapter.volume))].map(
                  (value) => (
                    <NativeSelectOption key={value} value={value}>
                      Volume {value}
                    </NativeSelectOption>
                  )
                )}
              </NativeSelect>
              <NativeSelect
                aria-label="Edition"
                value={editionId}
                onChange={(event) => {
                  setEditionId(event.target.value)
                  setVolume("")
                  setPage(1)
                }}
              >
                {editions.map((edition) => (
                  <NativeSelectOption key={edition.id} value={edition.id}>
                    {edition.title} · {edition.languageCode.toUpperCase()}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <Button
                variant="outline"
                onClick={() => setDescending(!descending)}
              >
                {descending ? "Newest" : "Oldest"}
              </Button>
            </div>
            <div className="divide-y rounded-lg border">
              {filtered
                .slice((currentPage - 1) * 12, currentPage * 12)
                .map((chapter) => (
                  <Link
                    key={chapter.id}
                    href={readerPath(`/chapter/${chapter.id}`, source)}
                    className="flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-primary/10"
                  >
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="text-sm font-medium">
                        Volume {chapter.volume} · Chapter {chapter.number}:{" "}
                        {chapter.title}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {chapter.group.name} ·{" "}
                        {chapter.wordCount !== null
                          ? `${chapter.wordCount} words${chapter.pageCount ? ` · ${chapter.pageCount} pages` : ""}`
                          : `${chapter.pageCount} pages`}{" "}
                        · {chapter.languageCode.toUpperCase()}
                      </span>
                    </div>
                    <Badge
                      variant={
                        lastChapter === chapter.id ? "default" : "secondary"
                      }
                    >
                      {lastChapter === chapter.id
                        ? "Reading"
                        : chapter.publishedAt.slice(0, 10)}
                    </Badge>
                  </Link>
                ))}
              {!filtered.length && (
                <p className="p-8 text-center text-muted-foreground">
                  No matching chapters.
                </p>
              )}
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="icon"
                aria-label="Previous chapter page"
                disabled={currentPage === 1}
                onClick={() => setPage(currentPage - 1)}
              >
                <ChevronLeft />
              </Button>
              <span className="text-sm">
                {currentPage} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="icon"
                aria-label="Next chapter page"
                disabled={currentPage === totalPages}
                onClick={() => setPage(currentPage + 1)}
              >
                <ChevronRight />
              </Button>
            </div>
          </TabsContent>
          <TabsContent value="comments">
            <ReaderComments
              key={item.id}
              resource={item.id}
              resourceType={item.type}
            />
          </TabsContent>
          <TabsContent value="recommendations">
            <PublicationGrid
              className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-3 min-[1921px]:grid-cols-4 min-[2560px]:grid-cols-5"
              items={getPublications(source)
                .filter(
                  (value) =>
                    value.id !== item.id &&
                    value.genres.some((genre) => item.genres.includes(genre))
                )
                .slice(0, 12)}
              source={source}
            />
          </TabsContent>
        </Tabs>
        <Card className="lg:order-first lg:sticky lg:top-20 lg:self-start">
          <CardHeader>
            <CardTitle>Publication information</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div>
              <h2 className="mb-2 text-sm font-semibold">Introduction</h2>
              <p
                className={`${expanded ? "" : "line-clamp-4"} text-sm leading-6 text-muted-foreground`}
              >
                {item.description} {item.description}
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? "Show less" : "Show more"}
              </Button>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <dt className="text-muted-foreground">Released</dt>
              <dd>{item.releaseYear}</dd>
              <dt className="text-muted-foreground">Original language</dt>
              <dd>{item.originalLanguageCode.toUpperCase()}</dd>
              <dt className="text-muted-foreground">Artists</dt>
              <dd>
                {item.artists.map((artist) => (
                  <Link
                    key={artist.id}
                    href={`/author/${artist.slug}`}
                    className="text-primary"
                  >
                    {artist.name}
                  </Link>
                ))}
              </dd>
              <dt className="text-muted-foreground">Translation groups</dt>
              <dd>
                {item.groups.map((group) => (
                  <Link
                    key={group.id}
                    href={readerPath(
                      `/group/${group.id}/${group.slug}`,
                      source
                    )}
                    className="text-primary"
                  >
                    {group.name}
                  </Link>
                ))}
              </dd>
            </dl>
            {manuscript && (
              <div className="flex flex-col gap-3 text-sm">
                <h2 className="font-semibold">Manuscript</h2>
                <p>
                  {manuscript.format} ·{" "}
                  {manuscript.totalWordCount.toLocaleString("en-US")} words
                </p>
                <p className="text-muted-foreground">{manuscript.copyright}</p>
              </div>
            )}
            {isNovel(item.type) && (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={
                    <Link
                      href={`/novel/${item.id}/character?source=${source}`}
                    />
                  }
                >
                  Characters
                </Button>
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={
                    <Link
                      href={`/novel/${item.id}/glossary?source=${source}`}
                    />
                  }
                >
                  Glossary
                </Button>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {item.tags.map((tag) => (
                <Link key={tag} href={`/tag/${encodeURIComponent(tag)}`}>
                  <Badge variant="outline">{tag}</Badge>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
      <AuthRequiredDialog
        open={authDialogOpen}
        onOpenChange={setAuthDialogOpen}
        returnTo={returnTo}
      />
    </div>
  )
}
