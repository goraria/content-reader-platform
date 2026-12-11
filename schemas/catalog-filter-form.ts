import { z } from "@gorth-com/structure/cores/zod"

export const catalogFilterFormSchema = z.object({
  q: z.string(),
  sort: z.string(),
  type: z.string(),
  status: z.string(),
  rating: z.string(),
  language: z.string(),
  author: z.string(),
  year: z
    .string()
    .refine(
      (value) =>
        !value ||
        (/^\d{4}$/.test(value) &&
          Number(value) >= 1000 &&
          Number(value) <= 2200),
      "Nhập năm từ 1000 đến 2200."
    ),
  tags: z.string().max(1000),
  exclude: z.string().max(1000),
})
