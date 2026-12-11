import { z } from "@gorth-com/structure/cores/zod"

export const editionMetadataFormSchema = z.object({
  title: z.string().trim().min(1),
  slug: z.string().trim().min(1),
  language: z.string().trim().min(1),
  type: z.enum(["original", "official", "fan_translation"]),
  group: z.string(),
})

export const volumeMetadataFormSchema = z.object({
  title: z.string(),
  number: z.string().trim().min(1),
  order: z
    .string()
    .trim()
    .min(1)
    .refine(
      (value) =>
        Number.isInteger(Number(value)) &&
        Number(value) >= 0 &&
        Number(value) <= 100_000,
      "Nhập thứ tự từ 0 đến 100000."
    ),
})
