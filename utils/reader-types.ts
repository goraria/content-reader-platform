export const publicationKinds = [
  "manga",
  "manhwa",
  "manhua",
  "comic",
  "webtoon",
  "novel",
  "web_novel",
  "light_novel",
  "one_shot",
] as const

export const publicationStatuses = [
  "draft",
  "ongoing",
  "completed",
  "hiatus",
  "cancelled",
] as const

export const contentRatings = ["everyone", "teen", "mature", "adult"] as const
export const novelTypes = ["novel", "web_novel", "light_novel"] as const
export function isNovel(type: PublicationKind) {
  return (novelTypes as readonly string[]).includes(type)
}

export type PublicationKind = (typeof publicationKinds)[number]
export type PublicationStatus = (typeof publicationStatuses)[number]
export type ContentRating = (typeof contentRatings)[number]

export interface Creator {
  id: string
  slug: string
  name: string
  biography: string | null
}
export interface Publication {
  id: string
  slug: string
  title: string
  description: string | null
  type: PublicationKind
  status: PublicationStatus
  rating: ContentRating
  direction: "left_to_right" | "right_to_left" | "vertical"
  releaseYear: number | null
  originalLanguageCode: string | null
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  version: number
  publishingState: string
  rightsStatus: string
  rightsStatement: string
  sourceUrl: string | null
  ownerId: string | null
  coverUrl: string | null
  authors: Creator[]
  genres: string[]
  tags: string[]
  chapterCount: number
}
export interface Edition {
  id: string
  slug: string
  storyId: string
  title: string
  languageCode: string
  type: "original" | "official" | "fan_translation"
  isPrimary: boolean
  groupId: string | null
}
export interface Chapter {
  id: string
  editionId: string
  volumeId: string | null
  number: string
  sortOrder: number
  title: string
  languageCode: string
  contentType: "images" | "text" | "mixed"
  status: "draft" | "scheduled" | "published" | "hidden" | "removed"
  wordCount: number
  pageCount: number
  version: number
  publishedAt: string | null
  availableAt: string | null
  sourceNote: string
  reviewRequested: boolean
  createdBy: string | null
}
export interface ChapterPage {
  id: string
  pageNumber: number
  assetId: string
  width: number
  height: number
  alt: string | null
  url: string
}
export interface ChapterData {
  permissions?: { review: boolean }
  publication: Publication
  edition: Edition
  chapter: Chapter
  content: { format: string; text: string | null } | null
  pages: ChapterPage[]
  neighbors: {
    id: string
    number: string
    title: string
    direction: "previous" | "next"
  }[]
}
export interface PublicationData {
  permissions?: { manage: boolean }
  publication: Publication
  editions: Edition[]
}
export interface ReaderCatalogData {
  items: Publication[]
  total: number
  page: number
  totalPages: number
  hasMore: boolean
}
export interface ReaderProgress {
  storyId: string
  chapterId: string | null
  status: string
  pageNumber: number | null
  progressPercent: number
  anchor: string | null
  version: number
  inLibrary: boolean
}
export interface PublicationGroup {
  id: string
  slug: string
  name: string
  description: string
}
export type ReaderSearchParams = Record<string, string | string[] | undefined>
