import { z } from "@gorth-com/structure/cores/zod"
import {
  chapterDraftFormSchema,
  chapterInput,
  editionInput,
  editorInput,
  referenceInput,
  volumeInput,
} from "@/schemas/reader"

const optionalId = z.union([z.literal(""), z.uuid()])

export const editionCreateFormSchema = editionInput
  .pick({ title: true, slug: true, language: true })
  .extend({ groupId: optionalId })

export const editorGrantFormSchema = z.object({
  userId: optionalId,
  role: editorInput.shape.role,
  language: editorInput.shape.language.unwrap(),
})

export const volumeCreateFormSchema = z.object({
  number: volumeInput.shape.number.refine(
    (value) => volumeInput.shape.sortOrder.safeParse(Number(value)).success,
    "Nhập số tập hợp lệ."
  ),
  title: volumeInput.shape.title.unwrap(),
})

export const referenceCreateFormSchema = referenceInput.pick({
  kind: true,
  name: true,
  description: true,
})

export const chapterCreateFormSchema = z.object({
  number: chapterInput.shape.number.refine(
    (value) =>
      chapterInput.shape.slug.safeParse("chapter-" + value.replaceAll(".", "-"))
        .success &&
      chapterInput.shape.sortOrder.safeParse(Math.round(Number(value) * 100))
        .success,
    "Nhập số chương hợp lệ."
  ),
  title: chapterInput.shape.title.unwrap(),
  contentType: chapterInput.shape.contentType,
  text: chapterInput.shape.text.unwrap(),
  sourceNote: chapterInput.shape.sourceNote.unwrap(),
  volumeId: optionalId,
  pages: chapterDraftFormSchema.shape.pages,
})
