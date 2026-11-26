"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Input } from "@gorth/primitive/default/input"
import {
  NativeSelect,
  NativeSelectOption,
} from "@gorth/primitive/default/native-select"
import { Card, CardContent } from "@gorth/primitive/default/card"
import { Button } from "@gorth/primitive/custom/button"
import { Badge } from "@gorth/primitive/custom/badge"
import { Grid2X2, List, Search, RotateCcw } from "@gorth/primitive/cores/lucide"
import { PageHeading } from "@/components/reader/page-heading"
import { PublicationGrid } from "@/components/reader/publication-card"
import { ReaderPagination } from "@/components/reader/pagination"
import {
  getCatalog,
  readerGenres,
  readerTags,
  creators,
  type ReaderSource,
} from "@/services/reader"
import type { ReaderSearchParams } from "@/lib/reader/types"
import {
  publicationKinds,
  publicationStatuses,
  contentRatings,
  isNovel,
} from "@/lib/reader/types"

export function ReaderCatalog({
  source = "gorth",
  title = "Tìm kiếm nâng cao",
  description,
  path = "/advanced-search",
  params = {},
  advanced = false,
  gridClassName,
}: {
  source?: ReaderSource
  title?: string
  description?: string
  path?: string
  params?: ReaderSearchParams
  advanced?: boolean
  gridClassName?: string
}) {
  const router = useRouter()
  const [horizontal, setHorizontal] = useState(false)
  const result = getCatalog(params, source)
  const val = (key: string) => String(params[key] ?? "")
  function submit(form: HTMLFormElement) {
    const query = new URLSearchParams()
    new FormData(form).forEach((value, key) => {
      if (String(value)) query.set(key, String(value))
    })
    if (!advanced)
      for (const key of ["author", "group", "tags"])
        if (val(key)) query.set(key, val(key))
    if (val("collection")) query.set("collection", val("collection"))
    router.push(`${path}?${query}`)
  }
  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        title={title}
        description={description}
        action={
          <div className="flex gap-2">
            <Button
              size="icon"
              variant={!horizontal ? "default" : "outline"}
              aria-label="Grid view"
              onClick={() => setHorizontal(false)}
            >
              <Grid2X2 />
            </Button>
            <Button
              size="icon"
              variant={horizontal ? "default" : "outline"}
              aria-label="List view"
              onClick={() => setHorizontal(true)}
            >
              <List />
            </Button>
          </div>
        }
      />
      <Card>
        <CardContent className="p-4">
          <form
            key={JSON.stringify(params)}
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              submit(event.currentTarget)
            }}
          >
            <div className="flex flex-wrap gap-2">
              <Input
                name="q"
                aria-label="Search stories"
                placeholder="Story title or author..."
                defaultValue={val("q")}
                className="min-w-40 flex-1"
              />
              <NativeSelect
                name="sort"
                aria-label="Sort"
                defaultValue={val("sort") || "updated"}
              >
                <NativeSelectOption value="updated">
                  Latest updates
                </NativeSelectOption>
                <NativeSelectOption value="created">
                  New releases
                </NativeSelectOption>
                <NativeSelectOption value="title">Title A–Z</NativeSelectOption>
                <NativeSelectOption value="rating">
                  Highest rated
                </NativeSelectOption>
                <NativeSelectOption value="views">
                  Most viewed
                </NativeSelectOption>
              </NativeSelect>
              <Button type="submit">
                <Search />
                Search
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                aria-label="Reset filters"
                onClick={() => router.push(path)}
              >
                <RotateCcw />
              </Button>
            </div>
            {advanced && (
              <>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <FilterSelect
                    label="Loại truyện"
                    name="type"
                    value={val("type")}
                    options={publicationKinds.filter(
                      (type) =>
                        !val("collection") ||
                        (val("collection") === "novel"
                          ? isNovel(type)
                          : !isNovel(type))
                    )}
                  />
                  <FilterSelect
                    label="Trạng thái"
                    name="status"
                    value={val("status")}
                    options={publicationStatuses.filter(
                      (status) => status !== "draft"
                    )}
                  />
                  <FilterSelect
                    label="Nội dung"
                    name="rating"
                    value={val("rating")}
                    options={contentRatings}
                  />
                  <FilterSelect
                    label="Ngôn ngữ bản dịch"
                    name="language"
                    value={val("language")}
                    options={["vi", "en"]}
                  />
                  <label className="flex flex-col gap-2 text-sm">
                    Tác giả
                    <NativeSelect name="author" defaultValue={val("author")}>
                      <NativeSelectOption value="">Tất cả</NativeSelectOption>
                      {creators.map((author) => (
                        <NativeSelectOption key={author.id} value={author.id}>
                          {author.name}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </label>
                  <label className="flex flex-col gap-2 text-sm">
                    Năm phát hành
                    <Input
                      name="year"
                      type="number"
                      min={1900}
                      max={2100}
                      defaultValue={val("year")}
                      placeholder="Tất cả"
                    />
                  </label>
                </div>
                <TagFilter
                  name="tags"
                  label="Bao gồm thể loại / tag"
                  defaultValue={val("tags")}
                />
                <TagFilter
                  name="exclude"
                  label="Loại trừ thể loại / tag"
                  defaultValue={val("exclude")}
                />
              </>
            )}
          </form>
        </CardContent>
      </Card>
      <PublicationGrid
        items={result.items}
        source={source}
        horizontal={horizontal}
        className={gridClassName}
      />
      <ReaderPagination {...result} path={path} params={params} />
    </div>
  )
}

function FilterSelect({
  label,
  name,
  value,
  options,
}: {
  label: string
  name: string
  value: string
  options: readonly string[]
}) {
  return (
    <label className="flex flex-col gap-2 text-sm">
      {label}
      <NativeSelect name={name} defaultValue={value}>
        <NativeSelectOption value="">Tất cả</NativeSelectOption>
        {options.map((option) => (
          <NativeSelectOption key={option} value={option}>
            {option}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </label>
  )
}
function TagFilter({
  label,
  name,
  defaultValue,
}: {
  label: string
  name: string
  defaultValue: string
}) {
  const [selected, setSelected] = useState(
    defaultValue.split(",").filter(Boolean)
  )
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <input type="hidden" name={name} value={selected.join(",")} />
      <div className="flex flex-wrap gap-2">
        {[...readerGenres, ...readerTags].map((tag) => (
          <Button
            key={tag}
            type="button"
            size="sm"
            variant={selected.includes(tag) ? "default" : "outline"}
            aria-pressed={selected.includes(tag)}
            onClick={() =>
              setSelected(
                selected.includes(tag)
                  ? selected.filter((item) => item !== tag)
                  : [...selected, tag]
              )
            }
          >
            {tag}
          </Button>
        ))}
      </div>
    </fieldset>
  )
}

export function ReaderTags() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        title="Thể loại"
        description="Khám phá những câu chuyện theo sở thích của bạn."
      />
      {[
        { title: "Thể loại", items: readerGenres },
        { title: "Chủ đề", items: readerTags },
      ].map((section) => (
        <section key={section.title} className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">{section.title}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {section.items.map((tag) => (
              <Link
                key={tag}
                href={`/tag/${encodeURIComponent(tag)}`}
                className="flex items-center justify-between rounded-lg border p-4 hover:bg-primary/10"
              >
                <span className="font-medium">{tag}</span>
                <Badge variant="secondary">
                  {getCatalog({ tags: tag }).total}
                </Badge>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
