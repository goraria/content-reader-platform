import {
  publications,
  creators,
  publicationGroups,
} from "@/lib/reader/mock-data"
import type {
  Chapter,
  Publication,
  ReaderSearchParams,
} from "@/lib/reader/types"
import { isNovel } from "@/lib/reader/types"
import {
  mockEditions,
  mockVolumes,
  mockChapters,
  mockChapterContent,
  mockManuscript,
  mockCharacters,
  mockGlossary,
} from "@/lib/reader/mock-content"

export type ReaderSource = "gorth" | "moetruyen"
export const readerGenres = [
  ...new Set(publications.flatMap((item) => item.genres)),
].sort()
export const readerTags = [
  ...new Set(publications.flatMap((item) => item.tags)),
].sort()
export { creators, publicationGroups }

export function getPublications(source: ReaderSource = "gorth") {
  return source === "moetruyen"
    ? publications.filter((_, index) => index % 2 === 0)
    : publications
}

export function getPublication(id: string, source: ReaderSource = "gorth") {
  const legacy = /^publication-(\d+)$/.exec(id)
  const canonicalId = legacy ? publications[Number(legacy[1]) - 1]?.id : id
  return getPublications(source).find(
    (item) => item.id === canonicalId && item.status !== "draft"
  )
}

export function getEditions(publication: Publication) {
  return mockEditions(publication)
}
export function getVolumes(publication: Publication, editionId: string) {
  const edition = getEditions(publication).find((item) => item.id === editionId)
  return edition ? mockVolumes(publication, edition) : []
}
export function getChapters(
  publication: Publication,
  editionId?: string
): Chapter[] {
  const editions = getEditions(publication)
  const edition = editionId
    ? editions.find((item) => item.id === editionId)
    : editions.find((item) => item.isPrimary)
  return edition
    ? mockChapters(publication, edition)
        .filter((item) => item.status === "published")
        .sort((a, b) => a.sortOrder - b.sortOrder)
    : []
}

export function getChapter(id: string, source: ReaderSource = "gorth") {
  const legacy = /^(publication-\d+)-chapter-(\d+)$/.exec(id)
  if (legacy) {
    const publication = getPublication(legacy[1], source)
    const chapter =
      publication && getChapters(publication)[Number(legacy[2]) - 1]
    if (chapter) id = chapter.id
  }
  for (const publication of getPublications(source)) {
    for (const edition of getEditions(publication)) {
      const chapters = getChapters(publication, edition.id)
      const chapter = chapters.find((item) => item.id === id)
      if (chapter)
        return {
          publication,
          edition,
          chapters,
          chapter,
          content: mockChapterContent(publication, chapter),
        }
    }
  }
  return null
}

export function getNovelManuscript(
  publication: Publication,
  editionId: string
) {
  const edition = getEditions(publication).find((item) => item.id === editionId)
  return edition ? mockManuscript(publication, edition) : null
}
export function getNovelCharacters(publication: Publication) {
  return mockCharacters(publication)
}
export function getNovelGlossary(publication: Publication) {
  return mockGlossary(publication)
}

export function getCatalog(
  params: ReaderSearchParams = {},
  source: ReaderSource = "gorth"
) {
  const text = (key: string) =>
    String(params[key] ?? "")
      .trim()
      .toLowerCase()
  const query = text("q")
  const selectedTags = text("tags").split(",").filter(Boolean)
  const excludedTags = text("exclude").split(",").filter(Boolean)
  const data = getPublications(source).filter((item) => {
    const terms = [
      item.title,
      ...item.alternativeTitles,
      item.description,
      ...item.authors.map((author) => author.name),
    ]
      .join(" ")
      .toLowerCase()
    const tags = [...item.genres, ...item.tags].map((value) =>
      value.toLowerCase()
    )
    return (
      item.status !== "draft" &&
      (!text("collection") ||
        (text("collection") === "novel"
          ? isNovel(item.type)
          : !isNovel(item.type))) &&
      (!query || terms.includes(query)) &&
      (!text("type") || item.type === text("type")) &&
      (!text("status") || item.status === text("status")) &&
      (!text("rating") || item.rating === text("rating")) &&
      (!text("language") ||
        item.translatedLanguages.includes(text("language"))) &&
      (!text("year") || String(item.releaseYear) === text("year")) &&
      (!text("author") ||
        [...item.authors, ...item.artists].some(
          (author) => author.id === text("author")
        )) &&
      (!text("group") ||
        item.groups.some((group) => group.id === text("group"))) &&
      selectedTags.every((tag) => tags.includes(tag)) &&
      !excludedTags.some((tag) => tags.includes(tag))
    )
  })
  data.sort((a, b) => {
    switch (text("sort")) {
      case "title":
        return a.title.localeCompare(b.title)
      case "rating":
        return b.stats.rating - a.stats.rating
      case "views":
        return b.stats.views - a.stats.views
      case "created":
        return b.createdAt.localeCompare(a.createdAt)
      default:
        return b.updatedAt.localeCompare(a.updatedAt)
    }
  })
  const totalPages = Math.max(1, Math.ceil(data.length / 24))
  const requestedPage = Number(params.page)
  const page = Math.min(
    totalPages,
    Math.max(1, Number.isSafeInteger(requestedPage) ? requestedPage : 1)
  )
  return {
    items: data.slice((page - 1) * 24, page * 24),
    total: data.length,
    page,
    totalPages,
  }
}
