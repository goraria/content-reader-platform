import { z } from "@gorth-com/structure/cores/zod"
import {
  publicationKinds,
  publicationStatuses,
  contentRatings,
} from "@/utils/reader-types"
export const readerId = z.uuid()
export const readerUploadAction = z.enum(["complete", "abort"])
export const readerReferenceKind = z.enum(["character", "glossary"])
export const readerStorageInput = z
  .object({ bucketName: z.string().min(1).max(255) })
  .strict()
export const readerSearchResult = z.object({
  data: z
    .array(
      z.object({
        resourceId: z.uuid(),
        resourceType: z.enum(["story", "chapter"]),
      })
    )
    .max(40),
})
export const readerPageQuery = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
  q: z.string().trim().max(200).default(""),
  source: z.literal("gorth").optional(),
  collection: z.enum(["", "novel", "manga"]).default(""),
  type: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.enum(publicationKinds).optional()
  ),
  status: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.enum(publicationStatuses).optional()
  ),
  rating: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.enum(contentRatings).optional()
  ),
  language: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().max(16).optional()
  ),
  tags: z.string().max(1000).default(""),
  exclude: z.string().max(1000).default(""),
  author: z.string().max(255).optional(),
  group: z.uuid().optional(),
  year: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.coerce.number().int().min(1000).max(2200).optional()
  ),
  sort: z.enum(["updated", "created", "title", "latest"]).default("updated"),
})
const slug = z
  .string()
  .trim()
  .min(1)
  .max(180)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const language = z
  .string()
  .min(2)
  .max(16)
  .regex(/^[a-zA-Z]+(?:-[a-zA-Z0-9]+)*$/)
export const rightsKinds = [
  "unknown",
  "owned",
  "licensed",
  "permission",
  "public_domain",
] as const
export const storyInput = z
  .object({
    title: z.string().trim().min(1).max(512),
    slug,
    type: z.enum(publicationKinds),
    description: z.string().max(20000).default(""),
    status: z.enum(publicationStatuses).default("ongoing"),
    rating: z.enum(contentRatings).default("everyone"),
    direction: z
      .enum(["left_to_right", "right_to_left", "vertical"])
      .default("left_to_right"),
    language: language.default("vi"),
    releaseYear: z.number().int().min(1000).max(2200).optional(),
    rightsStatus: z.enum(rightsKinds).default("unknown"),
    rightsStatement: z.string().max(5000).default(""),
    sourceUrl: z
      .union([z.url().startsWith("https://"), z.literal("")])
      .default(""),
    genreIds: z.array(z.uuid()).max(20).default([]),
    tagIds: z.array(z.uuid()).max(30).default([]),
    contributorIds: z.array(z.uuid()).max(20).default([]),
  })
  .strict()
export const storyDraftFormSchema = storyInput.pick({
  title: true,
  slug: true,
  type: true,
})

export const storyMetadataFormSchema = storyInput
  .pick({
    title: true,
    description: true,
    rating: true,
    rightsStatus: true,
    rightsStatement: true,
    sourceUrl: true,
  })
  .extend({
    description: storyInput.shape.description.unwrap(),
    rating: storyInput.shape.rating.unwrap(),
    rightsStatus: storyInput.shape.rightsStatus.unwrap(),
    rightsStatement: storyInput.shape.rightsStatement.unwrap(),
    sourceUrl: storyInput.shape.sourceUrl.unwrap(),
  })

export const storyUpdate = storyInput
  .partial()
  .extend({
    description: storyInput.shape.description.removeDefault().optional(),
    status: storyInput.shape.status.removeDefault().optional(),
    rating: storyInput.shape.rating.removeDefault().optional(),
    direction: storyInput.shape.direction.removeDefault().optional(),
    language: storyInput.shape.language.removeDefault().optional(),
    rightsStatus: storyInput.shape.rightsStatus.removeDefault().optional(),
    rightsStatement: storyInput.shape.rightsStatement
      .removeDefault()
      .optional(),
    sourceUrl: storyInput.shape.sourceUrl.removeDefault().optional(),
    genreIds: storyInput.shape.genreIds.removeDefault().optional(),
    tagIds: storyInput.shape.tagIds.removeDefault().optional(),
    contributorIds: storyInput.shape.contributorIds.removeDefault().optional(),
    version: z.number().int().positive(),
    coverAssetId: z.uuid().nullable().optional(),
  })
  .strict()
export const editionInput = z
  .object({
    title: z.string().min(1).max(512),
    slug,
    language,
    type: z
      .enum(["original", "official", "fan_translation"])
      .default("original"),
    groupId: z.uuid().nullable().default(null),
  })
  .strict()
export const volumeInput = z
  .object({
    number: z.string().min(1).max(32),
    title: z.string().max(512).default(""),
    sortOrder: z.number().int().min(0).max(100000),
  })
  .strict()
export const editionUpdate = editionInput
  .partial()
  .extend({
    type: editionInput.shape.type.removeDefault().optional(),
    groupId: editionInput.shape.groupId.removeDefault().optional(),
    version: z.number().int().positive(),
  })
  .strict()
export const volumeUpdate = volumeInput
  .partial()
  .extend({
    title: volumeInput.shape.title.removeDefault().optional(),
    version: z.number().int().positive(),
  })
  .strict()
export const pageAssetInput = z
  .object({
    assetId: z.uuid(),
    width: z.number().int().min(1).max(30000),
    height: z.number().int().min(1).max(100000),
    alt: z.string().max(1000).default(""),
  })
  .strict()
  .refine((p) => p.width * p.height <= 40000000, "Page pixel budget exceeded")
export const chapterInput = z
  .object({
    slug,
    number: z.string().min(1).max(32),
    title: z.string().max(512).default(""),
    sortOrder: z.number().int().min(0).max(100000),
    volumeId: z.uuid().nullable().default(null),
    contentType: z.enum(["images", "text", "mixed"]),
    text: z.string().max(1000000).default(""),
    pages: z.array(pageAssetInput).max(400).default([]),
    sourceNote: z.string().max(2000).default(""),
  })
  .strict()
export const chapterDraftFormSchema = z.object({
  title: chapterInput.shape.title.unwrap(),
  text: chapterInput.shape.text.unwrap(),
  pages: z
    .array(
      pageAssetInput.safeExtend({
        alt: pageAssetInput.shape.alt.unwrap(),
      })
    )
    .max(400),
})

export const chapterScheduleFormSchema = z.object({
  availableAt: z
    .string()
    .refine(
      (value) => Number.isFinite(Date.parse(value)),
      "Chọn ngày giờ xuất bản hợp lệ."
    ),
})

export const chapterUpdate = chapterInput
  .partial()
  .extend({
    title: chapterInput.shape.title.removeDefault().optional(),
    volumeId: chapterInput.shape.volumeId.removeDefault().optional(),
    text: chapterInput.shape.text.removeDefault().optional(),
    pages: chapterInput.shape.pages.removeDefault().optional(),
    sourceNote: chapterInput.shape.sourceNote.removeDefault().optional(),
    version: z.number().int().positive(),
  })
  .strict()
export const publicationAction = z
  .object({
    version: z.number().int().positive(),
    action: z.enum([
      "submit",
      "publish",
      "schedule",
      "hide",
      "remove",
      "restore",
    ]),
    availableAt: z.iso.datetime().optional(),
    revision: z.number().int().positive().optional(),
    reason: z.string().max(2000).default(""),
  })
  .strict()
export const editorInput = z
  .object({
    userId: z.uuid().optional(),
    groupId: z.uuid().optional(),
    role: z.enum(["editor", "reviewer"]),
    language: z.union([language, z.literal("*")]).default("*"),
    remove: z.boolean().default(false),
  })
  .strict()
  .refine(
    (v) => Boolean(v.userId) !== Boolean(v.groupId),
    "Choose one user or group"
  )
export const groupInput = z
  .object({
    name: z.string().trim().min(1).max(255),
    slug,
    description: z.string().max(5000).default(""),
  })
  .strict()
export const groupMemberInput = z
  .object({
    userId: z.uuid(),
    role: z.enum(["manager", "translator", "reviewer"]).default("translator"),
    remove: z.boolean().default(false),
  })
  .strict()
export const libraryCategories = [
  "reading",
  "planned",
  "completed",
  "on_hold",
  "dropped",
  "rereading",
] as const
export const readerLibraryQuery = readerPageQuery.pick({ page: true }).extend({
  category: z.enum(libraryCategories).optional(),
})
export const progressInput = z
  .object({
    storyId: z.uuid(),
    chapterId: z.uuid().nullable().optional(),
    status: z.enum(libraryCategories).optional(),
    inLibrary: z.boolean().optional(),
    pageNumber: z.number().int().min(0).max(400).optional(),
    anchor: z
      .string()
      .max(120)
      .regex(/^[a-zA-Z0-9_.:-]*$/)
      .optional(),
    progressPercent: z.number().int().min(0).max(100).optional(),
    version: z.number().int().min(0),
  })
  .strict()
export const importInput = z
  .object({ entries: z.array(progressInput.omit({ version: true })).max(500) })
  .strict()
export const preferenceInput = z
  .object({
    version: z.number().int().min(0),
    fontSize: z.number().int().min(16).max(32).default(20),
    lineHeight: z.number().min(1.4).max(2.5).default(1.9),
    font: z.enum(["serif", "sans-serif"]).default("serif"),
    width: z.enum(["38rem", "48rem", "64rem"]).default("48rem"),
    imageMode: z
      .enum(["long-strip", "single", "single-rtl", "double"])
      .default("long-strip"),
    dataSaver: z.boolean().default(false),
    language: language.default("vi"),
    showMature: z.boolean().default(false),
    adultConfirmed: z.boolean().default(false),
  })
  .strict()
  .refine(
    (v) => !v.showMature || v.adultConfirmed,
    "Age acknowledgement is required"
  )
export const referenceInput = z
  .object({
    kind: z.enum(["character", "glossary"]),
    name: z.string().trim().min(1).max(255),
    description: z.string().max(10000),
    slug: slug.optional(),
    language: language.default("vi"),
    spoilerChapterId: z.uuid().nullable().default(null),
  })
  .strict()
export const accessInput = z.object({
  resourceType: z.string().max(64),
  resourceId: z.uuid(),
  action: z
    .enum(["read", "comment", "share", "interact", "appeal"])
    .default("read"),
})
export const reportInput = z
  .object({
    resourceType: z.enum(["story", "chapter"]),
    resourceId: z.uuid(),
    reason: z.string().trim().min(5).max(2000),
  })
  .strict()
export const uploadInput = z
  .object({
    bucket: z.uuid(),
    filename: z.string().min(1).max(255),
    contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
    size: z
      .number()
      .int()
      .positive()
      .max(20 * 1024 * 1024),
  })
  .strict()
export const grantSchema = z.object({
  access_token: z.string().min(1),
  token_type: z.literal("Bearer"),
  expires_in: z.number().int().positive().max(600),
})
export const policyResult = z.object({
  removedResourceIds: z.array(z.string()).max(200),
  restrictedSubjects: z.array(z.string()).max(200),
})
