export { externalOriginTable } from "./external-origin"
import { userTable } from "@/database/auth"
export {
  userRole,
  userStatus,
  userTable,
  accountTable,
  rateLimitTable,
  sessionTable,
  verificationTable,
  revocationTable,
  proofTable,
} from "@/database/auth"
import { sql } from "drizzle-orm"
import { relations } from "drizzle-orm/_relations"
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"

export const storyType = pgEnum("story_type_enum", [
  "manga",
  "manhwa",
  "manhua",
  "comic",
  "webtoon",
  "novel",
  "web_novel",
  "light_novel",
  "one_shot",
])

export const publicationStatus = pgEnum("publication_status_enum", [
  "draft",
  "ongoing",
  "completed",
  "hiatus",
  "cancelled",
])

export const contentRating = pgEnum("content_rating_enum", [
  "everyone",
  "teen",
  "mature",
  "adult",
])

export const readingDirection = pgEnum("reading_direction_enum", [
  "left_to_right",
  "right_to_left",
  "vertical",
])

export const contributorKind = pgEnum("contributor_kind_enum", [
  "person",
  "group",
])

export const contributorRole = pgEnum("contributor_role_enum", [
  "author",
  "artist",
  "writer",
  "translator",
  "editor",
  "letterer",
])

export const editionType = pgEnum("edition_type_enum", [
  "original",
  "official",
  "fan_translation",
])

export const chapterContentType = pgEnum("chapter_content_type_enum", [
  "images",
  "text",
  "mixed",
])

export const chapterStatus = pgEnum("chapter_status_enum", [
  "draft",
  "scheduled",
  "published",
  "hidden",
  "removed",
])

export const contentFormat = pgEnum("content_format_enum", [
  "plain_text",
  "markdown",
  "html",
  "json",
])

export const storyRelationType = pgEnum("story_relation_type_enum", [
  "prequel",
  "sequel",
  "spin_off",
  "side_story",
  "adaptation",
  "alternative",
  "shared_universe",
])

export const sourceResourceType = pgEnum("source_resource_type_enum", [
  "story",
  "edition",
  "volume",
  "chapter",
  "contributor",
  "publisher",
])

export const readingStatus = pgEnum("reading_status_enum", [
  "planned",
  "reading",
  "completed",
  "on_hold",
  "dropped",
  "rereading",
])

export const readingMode = pgEnum("reading_mode_enum", ["paged", "continuous"])

export const novelFormat = pgEnum("novel_format_enum", [
  "web_serial",
  "ebook",
  "print",
])

export const novelRevisionStatus = pgEnum("novel_revision_status_enum", [
  "draft",
  "review",
  "published",
  "archived",
])

export type User = typeof userTable.$inferSelect
export type NewUser = typeof userTable.$inferInsert

export const publishersTable = pgTable(
  "publisher",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 255 }).notNull(),
    description: text("description"),
    websiteUrl: text("website_url"),
    image: text("image"),
    countryCode: varchar("country_code", { length: 2 }),
    metadata: jsonb("metadata").notNull().default(sql.raw("'{}'::jsonb")),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { mode: "date" }),
  },
  (table) => [
    uniqueIndex("publisher_slug_key").on(table.slug),
    index("publisher_name_idx").on(table.name),
  ]
)

export const contributorsTable = pgTable(
  "contributor",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 255 }).notNull(),
    kind: contributorKind("kind").notNull().default("person"),
    ownerUserId: uuid("owner_user_id").references(() => userTable.id, {
      onDelete: "set null",
    }),
    biography: text("biography"),
    image: text("image"),
    countryCode: varchar("country_code", { length: 2 }),
    metadata: jsonb("metadata").notNull().default(sql.raw("'{}'::jsonb")),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { mode: "date" }),
  },
  (table) => [
    uniqueIndex("contributor_slug_key").on(table.slug),
    index("contributor_name_idx").on(table.name),
  ]
)

export const genresTable = pgTable(
  "genre",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 100 }).notNull(),
    slug: varchar("slug", { length: 100 }).notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("genre_slug_key").on(table.slug)]
)

export const tagsTable = pgTable(
  "tag",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 100 }).notNull(),
    slug: varchar("slug", { length: 100 }).notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("tag_slug_key").on(table.slug)]
)

export const storiesTable = pgTable(
  "story",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: varchar("slug", { length: 255 }).notNull(),
    title: varchar("title", { length: 512 }).notNull(),
    description: text("description"),
    type: storyType("type").notNull(),
    status: publicationStatus("status").notNull().default("draft"),
    rating: contentRating("rating").notNull().default("everyone"),
    direction: readingDirection("direction").notNull().default("left_to_right"),
    originalLanguageCode: varchar("original_language_code", { length: 16 }),
    countryCode: varchar("country_code", { length: 2 }),
    releaseYear: integer("release_year"),
    coverImage: text("cover_image"),
    bannerImage: text("banner_image"),
    isLicensed: boolean("is_licensed").notNull().default(false),
    ownerUserId: uuid("owner_user_id").references(() => userTable.id, {
      onDelete: "set null",
    }),
    publishingState: text("publishing_state").notNull().default("draft"),
    rightsStatus: text("rights_status").notNull().default("unknown"),
    rightsStatement: text("rights_statement").notNull().default(""),
    sourceUrl: text("source_url"),
    version: integer("version").notNull().default(1),
    coverAssetId: uuid("cover_asset_id"),
    metadata: jsonb("metadata").notNull().default(sql.raw("'{}'::jsonb")),
    publishedAt: timestamp("published_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { mode: "date" }),
  },
  (table) => [
    uniqueIndex("story_slug_key").on(table.slug),
    index("story_type_status_idx").on(table.type, table.status),
    index("story_published_at_idx").on(table.publishedAt),
  ]
)

export const storyLocalizationsTable = pgTable(
  "story_localization",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storyId: uuid("story_id")
      .notNull()
      .references(() => storiesTable.id, { onDelete: "cascade" }),
    languageCode: varchar("language_code", { length: 16 }).notNull(),
    title: varchar("title", { length: 512 }).notNull(),
    alternativeTitles: text("alternative_titles")
      .array()
      .notNull()
      .default(sql.raw("'{}'::text[]")),
    description: text("description"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("story_localization_story_language_key").on(
      table.storyId,
      table.languageCode
    ),
    index("story_localization_language_idx").on(table.languageCode),
  ]
)

export const storyContributorsTable = pgTable(
  "story_contributor",
  {
    storyId: uuid("story_id")
      .notNull()
      .references(() => storiesTable.id, { onDelete: "cascade" }),
    contributorId: uuid("contributor_id")
      .notNull()
      .references(() => contributorsTable.id, { onDelete: "cascade" }),
    role: contributorRole("role").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.storyId, table.contributorId, table.role] }),
    index("story_contributor_contributor_id_idx").on(table.contributorId),
  ]
)

export const storyGenresTable = pgTable(
  "story_genre",
  {
    storyId: uuid("story_id")
      .notNull()
      .references(() => storiesTable.id, { onDelete: "cascade" }),
    genreId: uuid("genre_id")
      .notNull()
      .references(() => genresTable.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.storyId, table.genreId] }),
    index("story_genre_genre_id_idx").on(table.genreId),
  ]
)

export const storyTagsTable = pgTable(
  "story_tag",
  {
    storyId: uuid("story_id")
      .notNull()
      .references(() => storiesTable.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tagsTable.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.storyId, table.tagId] }),
    index("story_tag_tag_id_idx").on(table.tagId),
  ]
)

export const editionsTable = pgTable(
  "edition",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storyId: uuid("story_id")
      .notNull()
      .references(() => storiesTable.id, { onDelete: "cascade" }),
    publisherId: uuid("publisher_id").references(() => publishersTable.id, {
      onDelete: "set null",
    }),
    slug: varchar("slug", { length: 255 }).notNull(),
    title: varchar("title", { length: 512 }),
    languageCode: varchar("language_code", { length: 16 }).notNull(),
    type: editionType("type").notNull().default("official"),
    isbn10: varchar("isbn_10", { length: 10 }).unique(),
    isbn13: varchar("isbn_13", { length: 13 }).unique(),
    isPrimary: boolean("is_primary").notNull().default(false),
    translationGroupId: uuid("translation_group_id").references(
      () => contributorsTable.id,
      { onDelete: "set null" }
    ),
    coverImage: text("cover_image"),
    metadata: jsonb("metadata").notNull().default(sql.raw("'{}'::jsonb")),
    publishedAt: timestamp("published_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { mode: "date" }),
  },
  (table) => [
    uniqueIndex("edition_slug_key").on(table.slug),
    index("edition_story_language_idx").on(table.storyId, table.languageCode),
    index("edition_publisher_id_idx").on(table.publisherId),
  ]
)

export const volumesTable = pgTable(
  "volume",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => editionsTable.id, { onDelete: "cascade" }),
    number: varchar("number", { length: 32 }).notNull(),
    sortOrder: integer("sort_order").notNull(),
    title: varchar("title", { length: 512 }),
    description: text("description"),
    coverImage: text("cover_image"),
    publishedAt: timestamp("published_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("volume_edition_number_key").on(table.editionId, table.number),
    uniqueIndex("volume_edition_sort_order_key").on(
      table.editionId,
      table.sortOrder
    ),
  ]
)

export const chaptersTable = pgTable(
  "chapter",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => editionsTable.id, { onDelete: "cascade" }),
    volumeId: uuid("volume_id").references(() => volumesTable.id, {
      onDelete: "set null",
    }),
    slug: varchar("slug", { length: 255 }).notNull(),
    number: varchar("number", { length: 32 }).notNull(),
    sortOrder: integer("sort_order").notNull(),
    title: varchar("title", { length: 512 }),
    description: text("description"),
    contentType: chapterContentType("content_type").notNull(),
    status: chapterStatus("status").notNull().default("draft"),
    isPremium: boolean("is_premium").notNull().default(false),
    version: integer("version").notNull().default(1),
    createdByUserId: uuid("created_by_user_id").references(() => userTable.id, {
      onDelete: "set null",
    }),
    reviewedByUserId: uuid("reviewed_by_user_id").references(
      () => userTable.id,
      { onDelete: "set null" }
    ),
    reviewRequested: boolean("review_requested").notNull().default(false),
    sourceNote: text("source_note").notNull().default(""),
    pageCount: integer("page_count"),
    wordCount: integer("word_count"),
    publishedAt: timestamp("published_at", { mode: "date" }),
    availableAt: timestamp("available_at", { mode: "date" }),
    metadata: jsonb("metadata").notNull().default(sql.raw("'{}'::jsonb")),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { mode: "date" }),
  },
  (table) => [
    uniqueIndex("chapter_edition_slug_key").on(table.editionId, table.slug),
    uniqueIndex("reader_chapter_number_key").on(table.editionId, table.number),
    uniqueIndex("chapter_edition_sort_order_key").on(
      table.editionId,
      table.sortOrder
    ),
    index("chapter_volume_id_idx").on(table.volumeId),
    index("chapter_status_available_at_idx").on(
      table.status,
      table.availableAt
    ),
  ]
)

export const chapterContentsTable = pgTable(
  "chapter_content",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    chapterId: uuid("chapter_id")
      .notNull()
      .references(() => chaptersTable.id, { onDelete: "cascade" }),
    format: contentFormat("format").notNull(),
    text: text("text"),
    structuredContent: jsonb("structured_content"),
    checksum: varchar("checksum", { length: 128 }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("chapter_content_chapter_id_key").on(table.chapterId)]
)

export const chapterPagesTable = pgTable(
  "chapter_page",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    chapterId: uuid("chapter_id")
      .notNull()
      .references(() => chaptersTable.id, { onDelete: "cascade" }),
    pageNumber: integer("page_number").notNull(),
    imageUrl: text("image_url").notNull(),
    mediaAssetId: uuid("media_asset_id"),
    fallbackImageUrl: text("fallback_image_url"),
    altText: text("alt_text"),
    mimeType: varchar("mime_type", { length: 100 }),
    width: integer("width"),
    height: integer("height"),
    fileSize: integer("file_size"),
    checksum: varchar("checksum", { length: 128 }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("chapter_page_chapter_page_key").on(
      table.chapterId,
      table.pageNumber
    ),
  ]
)

export const novelManuscriptsTable = pgTable(
  "novel_manuscript",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => editionsTable.id, { onDelete: "cascade" }),
    format: novelFormat("format").notNull(),
    synopsis: text("synopsis"),
    copyright: text("copyright"),
    totalWordCount: integer("total_word_count").notNull().default(0),
    metadata: jsonb("metadata").notNull().default(sql.raw("'{}'::jsonb")),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("novel_manuscript_edition_id_key").on(table.editionId),
  ]
)

export const novelChapterRevisionsTable = pgTable(
  "novel_chapter_revision",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    chapterId: uuid("chapter_id")
      .notNull()
      .references(() => chaptersTable.id, { onDelete: "cascade" }),
    revisionNumber: integer("revision_number").notNull(),
    status: novelRevisionStatus("status").notNull().default("draft"),
    format: contentFormat("format").notNull(),
    text: text("text"),
    structuredContent: jsonb("structured_content"),
    wordCount: integer("word_count").notNull().default(0),
    changeSummary: text("change_summary"),
    createdByUserId: uuid("created_by_user_id").references(() => userTable.id, {
      onDelete: "set null",
    }),
    publishedAt: timestamp("published_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("novel_chapter_revision_chapter_revision_key").on(
      table.chapterId,
      table.revisionNumber
    ),
    index("novel_chapter_revision_status_idx").on(
      table.chapterId,
      table.status
    ),
    index("novel_chapter_revision_created_by_user_id_idx").on(
      table.createdByUserId
    ),
  ]
)

export const novelGlossaryEntriesTable = pgTable(
  "novel_glossary_entry",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storyId: uuid("story_id")
      .notNull()
      .references(() => storiesTable.id, { onDelete: "cascade" }),
    term: varchar("term", { length: 255 }).notNull(),
    normalizedTerm: varchar("normalized_term", { length: 255 }).notNull(),
    languageCode: varchar("language_code", { length: 16 }).notNull(),
    definition: text("definition").notNull(),
    aliases: text("aliases").array().notNull().default(sql.raw("'{}'::text[]")),
    spoilerChapterId: uuid("spoiler_chapter_id").references(
      () => chaptersTable.id,
      { onDelete: "set null" }
    ),
    metadata: jsonb("metadata").notNull().default(sql.raw("'{}'::jsonb")),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("novel_glossary_story_language_term_key").on(
      table.storyId,
      table.languageCode,
      table.normalizedTerm
    ),
    index("novel_glossary_spoiler_chapter_id_idx").on(table.spoilerChapterId),
  ]
)

export const novelCharactersTable = pgTable(
  "novel_character",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storyId: uuid("story_id")
      .notNull()
      .references(() => storiesTable.id, { onDelete: "cascade" }),
    slug: varchar("slug", { length: 255 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    aliases: text("aliases").array().notNull().default(sql.raw("'{}'::text[]")),
    description: text("description"),
    image: text("image"),
    firstAppearanceChapterId: uuid("first_appearance_chapter_id").references(
      () => chaptersTable.id,
      { onDelete: "set null" }
    ),
    metadata: jsonb("metadata").notNull().default(sql.raw("'{}'::jsonb")),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { mode: "date" }),
  },
  (table) => [
    uniqueIndex("novel_character_story_slug_key").on(table.storyId, table.slug),
    index("novel_character_first_appearance_chapter_id_idx").on(
      table.firstAppearanceChapterId
    ),
  ]
)

export const storyRelationsTable = pgTable(
  "story_relation",
  {
    sourceStoryId: uuid("source_story_id")
      .notNull()
      .references(() => storiesTable.id, { onDelete: "cascade" }),
    targetStoryId: uuid("target_story_id")
      .notNull()
      .references(() => storiesTable.id, { onDelete: "cascade" }),
    type: storyRelationType("type").notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({
      columns: [table.sourceStoryId, table.targetStoryId, table.type],
    }),
    index("story_relation_target_story_id_idx").on(table.targetStoryId),
  ]
)

export const contentSourcesTable = pgTable(
  "content_source",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 255 }).notNull(),
    baseUrl: text("base_url"),
    image: text("image"),
    isActive: boolean("is_active").notNull().default(true),
    metadata: jsonb("metadata").notNull().default(sql.raw("'{}'::jsonb")),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("content_source_slug_key").on(table.slug)]
)

export const sourceMappingsTable = pgTable(
  "source_mapping",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => contentSourcesTable.id, { onDelete: "cascade" }),
    resourceType: sourceResourceType("resource_type").notNull(),
    resourceId: uuid("resource_id").notNull(),
    externalId: text("external_id").notNull(),
    externalUrl: text("external_url"),
    sourcePayload: jsonb("source_payload"),
    lastSyncedAt: timestamp("last_synced_at", { mode: "date" })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("source_mapping_source_external_key").on(
      table.sourceId,
      table.resourceType,
      table.externalId
    ),
    uniqueIndex("source_mapping_source_resource_key").on(
      table.sourceId,
      table.resourceType,
      table.resourceId
    ),
    index("source_mapping_resource_idx").on(
      table.resourceType,
      table.resourceId
    ),
  ]
)

export const readingProgressTable = pgTable(
  "reading_progress",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    storyId: uuid("story_id")
      .notNull()
      .references(() => storiesTable.id, { onDelete: "cascade" }),
    chapterId: uuid("chapter_id").references(() => chaptersTable.id, {
      onDelete: "set null",
    }),
    status: readingStatus("status").notNull().default("planned"),
    pageNumber: integer("page_number"),
    progressPercent: integer("progress_percent").notNull().default(0),
    version: integer("version").notNull().default(1),
    inLibrary: boolean("in_library").notNull().default(false),
    positionAnchor: text("position_anchor"),
    startedAt: timestamp("started_at", { mode: "date" }),
    completedAt: timestamp("completed_at", { mode: "date" }),
    lastReadAt: timestamp("last_read_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("reading_progress_user_story_key").on(
      table.userId,
      table.storyId
    ),
    index("reading_progress_user_status_idx").on(table.userId, table.status),
    index("reading_progress_story_id_idx").on(table.storyId),
    index("reading_progress_last_read_at_idx").on(table.lastReadAt),
  ]
)

export const readingSessionsTable = pgTable(
  "reading_session",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    storyId: uuid("story_id")
      .notNull()
      .references(() => storiesTable.id, { onDelete: "cascade" }),
    chapterId: uuid("chapter_id")
      .notNull()
      .references(() => chaptersTable.id, { onDelete: "cascade" }),
    startPage: integer("start_page"),
    endPage: integer("end_page"),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    deviceId: varchar("device_id", { length: 255 }),
    metadata: jsonb("metadata").notNull().default(sql.raw("'{}'::jsonb")),
    startedAt: timestamp("started_at", { mode: "date" }).notNull().defaultNow(),
    endedAt: timestamp("ended_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("reading_session_user_started_at_idx").on(
      table.userId,
      table.startedAt
    ),
    index("reading_session_story_id_idx").on(table.storyId),
    index("reading_session_chapter_id_idx").on(table.chapterId),
  ]
)

export const readerPreferencesTable = pgTable(
  "reader_preference",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    preferredLanguageCode: varchar("preferred_language_code", { length: 16 }),
    fallbackLanguageCodes: text("fallback_language_codes")
      .array()
      .notNull()
      .default(sql.raw("'{}'::text[]")),
    mode: readingMode("mode").notNull().default("paged"),
    direction: readingDirection("direction").notNull().default("left_to_right"),
    dataSaver: boolean("data_saver").notNull().default(false),
    autoAdvance: boolean("auto_advance").notNull().default(false),
    version: integer("version").notNull().default(1),
    metadata: jsonb("metadata").notNull().default(sql.raw("'{}'::jsonb")),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("reader_preference_user_id_key").on(table.userId)]
)

export const usersRelations = relations(userTable, ({ many, one }) => ({
  readingProgress: many(readingProgressTable),
  readingSessions: many(readingSessionsTable),
  novelChapterRevisions: many(novelChapterRevisionsTable),
  readerPreferences: one(readerPreferencesTable, {
    fields: [userTable.id],
    references: [readerPreferencesTable.userId],
  }),
}))

export const publishersRelations = relations(publishersTable, ({ many }) => ({
  editions: many(editionsTable),
}))

export const contributorsRelations = relations(
  contributorsTable,
  ({ many }) => ({
    stories: many(storyContributorsTable),
  })
)

export const genresRelations = relations(genresTable, ({ many }) => ({
  stories: many(storyGenresTable),
}))

export const tagsRelations = relations(tagsTable, ({ many }) => ({
  stories: many(storyTagsTable),
}))

export const storiesRelations = relations(storiesTable, ({ many }) => ({
  localizations: many(storyLocalizationsTable),
  contributors: many(storyContributorsTable),
  genres: many(storyGenresTable),
  tags: many(storyTagsTable),
  editions: many(editionsTable),
  outgoingRelations: many(storyRelationsTable, {
    relationName: "sourceStoryRelations",
  }),
  incomingRelations: many(storyRelationsTable, {
    relationName: "targetStoryRelations",
  }),
  readingProgress: many(readingProgressTable),
  readingSessions: many(readingSessionsTable),
  novelGlossaryEntries: many(novelGlossaryEntriesTable),
  novelCharacters: many(novelCharactersTable),
}))

export const storyLocalizationsRelations = relations(
  storyLocalizationsTable,
  ({ one }) => ({
    story: one(storiesTable, {
      fields: [storyLocalizationsTable.storyId],
      references: [storiesTable.id],
    }),
  })
)

export const storyContributorsRelations = relations(
  storyContributorsTable,
  ({ one }) => ({
    story: one(storiesTable, {
      fields: [storyContributorsTable.storyId],
      references: [storiesTable.id],
    }),
    contributor: one(contributorsTable, {
      fields: [storyContributorsTable.contributorId],
      references: [contributorsTable.id],
    }),
  })
)

export const storyGenresRelations = relations(storyGenresTable, ({ one }) => ({
  story: one(storiesTable, {
    fields: [storyGenresTable.storyId],
    references: [storiesTable.id],
  }),
  genre: one(genresTable, {
    fields: [storyGenresTable.genreId],
    references: [genresTable.id],
  }),
}))

export const storyTagsRelations = relations(storyTagsTable, ({ one }) => ({
  story: one(storiesTable, {
    fields: [storyTagsTable.storyId],
    references: [storiesTable.id],
  }),
  tag: one(tagsTable, {
    fields: [storyTagsTable.tagId],
    references: [tagsTable.id],
  }),
}))

export const editionsRelations = relations(editionsTable, ({ many, one }) => ({
  story: one(storiesTable, {
    fields: [editionsTable.storyId],
    references: [storiesTable.id],
  }),
  publisher: one(publishersTable, {
    fields: [editionsTable.publisherId],
    references: [publishersTable.id],
  }),
  volumes: many(volumesTable),
  chapters: many(chaptersTable),
  novelManuscript: one(novelManuscriptsTable),
}))

export const volumesRelations = relations(volumesTable, ({ many, one }) => ({
  edition: one(editionsTable, {
    fields: [volumesTable.editionId],
    references: [editionsTable.id],
  }),
  chapters: many(chaptersTable),
}))

export const chaptersRelations = relations(chaptersTable, ({ many, one }) => ({
  edition: one(editionsTable, {
    fields: [chaptersTable.editionId],
    references: [editionsTable.id],
  }),
  volume: one(volumesTable, {
    fields: [chaptersTable.volumeId],
    references: [volumesTable.id],
  }),
  content: one(chapterContentsTable),
  pages: many(chapterPagesTable),
  novelRevisions: many(novelChapterRevisionsTable),
  glossarySpoilers: many(novelGlossaryEntriesTable),
  characterIntroductions: many(novelCharactersTable),
  readingProgress: many(readingProgressTable),
  readingSessions: many(readingSessionsTable),
}))

export const chapterContentsRelations = relations(
  chapterContentsTable,
  ({ one }) => ({
    chapter: one(chaptersTable, {
      fields: [chapterContentsTable.chapterId],
      references: [chaptersTable.id],
    }),
  })
)

export const chapterPagesRelations = relations(
  chapterPagesTable,
  ({ one }) => ({
    chapter: one(chaptersTable, {
      fields: [chapterPagesTable.chapterId],
      references: [chaptersTable.id],
    }),
  })
)

export const novelManuscriptsRelations = relations(
  novelManuscriptsTable,
  ({ one }) => ({
    edition: one(editionsTable, {
      fields: [novelManuscriptsTable.editionId],
      references: [editionsTable.id],
    }),
  })
)

export const novelChapterRevisionsRelations = relations(
  novelChapterRevisionsTable,
  ({ one }) => ({
    chapter: one(chaptersTable, {
      fields: [novelChapterRevisionsTable.chapterId],
      references: [chaptersTable.id],
    }),
    createdByUser: one(userTable, {
      fields: [novelChapterRevisionsTable.createdByUserId],
      references: [userTable.id],
    }),
  })
)

export const novelGlossaryEntriesRelations = relations(
  novelGlossaryEntriesTable,
  ({ one }) => ({
    story: one(storiesTable, {
      fields: [novelGlossaryEntriesTable.storyId],
      references: [storiesTable.id],
    }),
    spoilerChapter: one(chaptersTable, {
      fields: [novelGlossaryEntriesTable.spoilerChapterId],
      references: [chaptersTable.id],
    }),
  })
)

export const novelCharactersRelations = relations(
  novelCharactersTable,
  ({ one }) => ({
    story: one(storiesTable, {
      fields: [novelCharactersTable.storyId],
      references: [storiesTable.id],
    }),
    firstAppearanceChapter: one(chaptersTable, {
      fields: [novelCharactersTable.firstAppearanceChapterId],
      references: [chaptersTable.id],
    }),
  })
)

export const storyRelationsRelations = relations(
  storyRelationsTable,
  ({ one }) => ({
    sourceStory: one(storiesTable, {
      fields: [storyRelationsTable.sourceStoryId],
      references: [storiesTable.id],
      relationName: "sourceStoryRelations",
    }),
    targetStory: one(storiesTable, {
      fields: [storyRelationsTable.targetStoryId],
      references: [storiesTable.id],
      relationName: "targetStoryRelations",
    }),
  })
)

export const contentSourcesRelations = relations(
  contentSourcesTable,
  ({ many }) => ({
    mappings: many(sourceMappingsTable),
  })
)

export const sourceMappingsRelations = relations(
  sourceMappingsTable,
  ({ one }) => ({
    source: one(contentSourcesTable, {
      fields: [sourceMappingsTable.sourceId],
      references: [contentSourcesTable.id],
    }),
  })
)

export const readingProgressRelations = relations(
  readingProgressTable,
  ({ one }) => ({
    user: one(userTable, {
      fields: [readingProgressTable.userId],
      references: [userTable.id],
    }),
    story: one(storiesTable, {
      fields: [readingProgressTable.storyId],
      references: [storiesTable.id],
    }),
    chapter: one(chaptersTable, {
      fields: [readingProgressTable.chapterId],
      references: [chaptersTable.id],
    }),
  })
)

export const readingSessionsRelations = relations(
  readingSessionsTable,
  ({ one }) => ({
    user: one(userTable, {
      fields: [readingSessionsTable.userId],
      references: [userTable.id],
    }),
    story: one(storiesTable, {
      fields: [readingSessionsTable.storyId],
      references: [storiesTable.id],
    }),
    chapter: one(chaptersTable, {
      fields: [readingSessionsTable.chapterId],
      references: [chaptersTable.id],
    }),
  })
)

export const readerPreferencesRelations = relations(
  readerPreferencesTable,
  ({ one }) => ({
    user: one(userTable, {
      fields: [readerPreferencesTable.userId],
      references: [userTable.id],
    }),
  })
)

export type Publisher = typeof publishersTable.$inferSelect
export type NewPublisher = typeof publishersTable.$inferInsert
export type Contributor = typeof contributorsTable.$inferSelect
export type NewContributor = typeof contributorsTable.$inferInsert
export type Genre = typeof genresTable.$inferSelect
export type NewGenre = typeof genresTable.$inferInsert
export type Tag = typeof tagsTable.$inferSelect
export type NewTag = typeof tagsTable.$inferInsert
export type Story = typeof storiesTable.$inferSelect
export type NewStory = typeof storiesTable.$inferInsert
export type StoryLocalization = typeof storyLocalizationsTable.$inferSelect
export type NewStoryLocalization = typeof storyLocalizationsTable.$inferInsert
export type StoryContributor = typeof storyContributorsTable.$inferSelect
export type NewStoryContributor = typeof storyContributorsTable.$inferInsert
export type StoryGenre = typeof storyGenresTable.$inferSelect
export type NewStoryGenre = typeof storyGenresTable.$inferInsert
export type StoryTag = typeof storyTagsTable.$inferSelect
export type NewStoryTag = typeof storyTagsTable.$inferInsert
export type Edition = typeof editionsTable.$inferSelect
export type NewEdition = typeof editionsTable.$inferInsert
export type Volume = typeof volumesTable.$inferSelect
export type NewVolume = typeof volumesTable.$inferInsert
export type Chapter = typeof chaptersTable.$inferSelect
export type NewChapter = typeof chaptersTable.$inferInsert
export type ChapterContent = typeof chapterContentsTable.$inferSelect
export type NewChapterContent = typeof chapterContentsTable.$inferInsert
export type ChapterPage = typeof chapterPagesTable.$inferSelect
export type NewChapterPage = typeof chapterPagesTable.$inferInsert
export type NovelManuscript = typeof novelManuscriptsTable.$inferSelect
export type NewNovelManuscript = typeof novelManuscriptsTable.$inferInsert
export type NovelChapterRevision =
  typeof novelChapterRevisionsTable.$inferSelect
export type NewNovelChapterRevision =
  typeof novelChapterRevisionsTable.$inferInsert
export type NovelGlossaryEntry = typeof novelGlossaryEntriesTable.$inferSelect
export type NewNovelGlossaryEntry =
  typeof novelGlossaryEntriesTable.$inferInsert
export type NovelCharacter = typeof novelCharactersTable.$inferSelect
export type NewNovelCharacter = typeof novelCharactersTable.$inferInsert
export type StoryRelation = typeof storyRelationsTable.$inferSelect
export type NewStoryRelation = typeof storyRelationsTable.$inferInsert
export type ContentSource = typeof contentSourcesTable.$inferSelect
export type NewContentSource = typeof contentSourcesTable.$inferInsert
export type SourceMapping = typeof sourceMappingsTable.$inferSelect
export type NewSourceMapping = typeof sourceMappingsTable.$inferInsert
export type ReadingProgress = typeof readingProgressTable.$inferSelect
export type NewReadingProgress = typeof readingProgressTable.$inferInsert
export type ReadingSession = typeof readingSessionsTable.$inferSelect
export type NewReadingSession = typeof readingSessionsTable.$inferInsert
export type ReaderPreferences = typeof readerPreferencesTable.$inferSelect
export type NewReaderPreferences = typeof readerPreferencesTable.$inferInsert

export type UserRow = typeof userTable.$inferSelect
export const readerEditorsTable = pgTable(
  "reader_editor",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storyId: uuid("story_id")
      .notNull()
      .references(() => storiesTable.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => userTable.id, {
      onDelete: "cascade",
    }),
    groupId: uuid("group_id").references(() => contributorsTable.id, {
      onDelete: "cascade",
    }),
    role: text("role").notNull(),
    languageCode: text("language_code").notNull().default("*"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("reader_editor_user_key")
      .on(t.storyId, t.userId, t.languageCode)
      .where(sql`${t.userId} IS NOT NULL`),
    uniqueIndex("reader_editor_group_key")
      .on(t.storyId, t.groupId, t.languageCode)
      .where(sql`${t.groupId} IS NOT NULL`),
  ]
)
export const readerGroupMembersTable = pgTable(
  "reader_group_member",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => contributorsTable.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("reader_group_member_group_id_user_id_key").on(
      t.groupId,
      t.userId
    ),
  ]
)
export const readerOutboxTable = pgTable(
  "reader_outbox",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    resourceType: text("resource_type").notNull(),
    resourceId: uuid("resource_id").notNull(),
    actorId: uuid("actor_id").references(() => userTable.id, {
      onDelete: "set null",
    }),
    eventType: text("event_type").notNull(),
    revision: integer("revision").notNull(),
    stage: text("stage").notNull().default("insight"),
    notificationCursor: uuid("notification_cursor"),
    status: text("status").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    availableAt: timestamp("available_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    leaseToken: uuid("lease_token"),
    leaseUntil: timestamp("lease_until", { withTimezone: true }),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex(
      "reader_outbox_resource_type_resource_id_revision_event_type_key"
    ).on(t.resourceType, t.resourceId, t.revision, t.eventType),
    index("reader_outbox_ready_idx").on(t.status, t.availableAt),
  ]
)
export { platformServiceTable } from "./platform-service";
