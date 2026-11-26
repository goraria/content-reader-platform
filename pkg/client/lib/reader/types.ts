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

export interface CoverPalette {
  from: string
  via: string
  to: string
  accent: string
}

export interface Creator {
  id: string
  slug: string
  name: string
  biography: string
}

export interface PublicationGroup {
  id: string
  slug: string
  name: string
  description: string
}

export interface PublicationStats {
  rating: number
  views: number
  follows: number
  comments: number
}

export interface Publication {
  id: string
  slug: string
  title: string
  alternativeTitles: string[]
  description: string
  type: PublicationKind
  status: PublicationStatus
  rating: ContentRating
  releaseYear: number
  originalLanguageCode: string
  direction: "left_to_right" | "right_to_left" | "vertical"
  translatedLanguages: string[]
  genres: string[]
  tags: string[]
  authors: Creator[]
  artists: Creator[]
  groups: PublicationGroup[]
  chapterCount: number
  latestChapter: number
  featured: boolean
  cover: CoverPalette
  stats: PublicationStats
  createdAt: string
  updatedAt: string
}

export interface Chapter {
  id: string
  editionId: string
  volumeId: string | null
  number: string
  sortOrder: number
  volume: string
  title: string
  languageCode: string
  contentType: "images" | "text" | "mixed"
  status: "draft" | "scheduled" | "published" | "hidden" | "removed"
  wordCount: number | null
  pageCount: number
  group: PublicationGroup
  publishedAt: string
}

// Public read models: database field names, ISO timestamps, explicit joined data.
// Browser code must not import the server's Drizzle module.
export interface Edition {
  id: string
  storyId: string
  title: string
  languageCode: string
  type: "original" | "official" | "fan_translation"
  isPrimary: boolean
}
export interface Volume {
  id: string
  editionId: string
  number: string
  sortOrder: number
  title: string
}
export interface ChapterContent {
  id: string
  chapterId: string
  format: "plain_text" | "markdown" | "html" | "json"
  text: string | null
  structuredContent: unknown
}
export interface NovelManuscript {
  id: string
  editionId: string
  format: "web_serial" | "ebook" | "print"
  synopsis: string
  copyright: string
  totalWordCount: number
}
export interface NovelCharacter {
  id: string
  storyId: string
  slug: string
  name: string
  aliases: string[]
  description: string
  firstAppearanceChapterId: string | null
}
export interface NovelGlossaryEntry {
  id: string
  storyId: string
  term: string
  normalizedTerm: string
  languageCode: string
  definition: string
  aliases: string[]
  spoilerChapterId: string | null
}

export type ReaderSearchParams = Record<string, string | string[] | undefined>
