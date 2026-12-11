import {
  contentRatings,
  publicationKinds,
  publicationStatuses,
  type ReaderSearchParams,
} from "@/utils/reader-types"
import type { z } from "@gorth-com/structure/cores/zod"
import type { chapterCreateFormSchema } from "@/schemas/studio-workflow-form"

export const libraryCategoryLabels = {
  reading: "Đang đọc",
  planned: "Dự định đọc",
  completed: "Đã đọc",
  on_hold: "Tạm dừng",
  dropped: "Dừng đọc",
  rereading: "Đọc lại",
}

export function getCatalogFilterFields(advanced: boolean) {
  return [
    {
      name: "q",
      label: "Tìm truyện",
      placeholder: "Tên truyện, mô tả…",
      type: "search",
    },
    ...(advanced
      ? ([
          {
            name: "language",
            label: "Ngôn ngữ",
            placeholder: "Ngôn ngữ (vi, en…)",
            type: "text",
          },
          {
            name: "year",
            label: "Năm phát hành",
            placeholder: "",
            type: "number",
          },
        ] as const)
      : []),
  ] as const
}

export function getCatalogFilterChoices(
  advanced: boolean,
  author: ReaderSearchParams["author"],
  people: readonly { id: string; name: string }[]
) {
  return [
    {
      name: "sort",
      label: "Sắp xếp",
      items: [
        ["updated", "Mới cập nhật"],
        ["created", "Mới thêm"],
        ["latest", "Chương mới"],
        ["title", "Tên truyện"],
      ],
    },
    ...(advanced
      ? [
          {
            name: "type" as const,
            label: "Loại truyện",
            items: [["", "Mọi loại"], ...publicationKinds.map((v) => [v, v])],
          },
          {
            name: "status" as const,
            label: "Trạng thái",
            items: [
              ["", "Mọi trạng thái"],
              ...publicationStatuses.map((v) => [v, v]),
            ],
          },
          {
            name: "rating" as const,
            label: "Nhãn độ tuổi",
            items: [
              ["", "Mọi nhãn được phép"],
              ...contentRatings.map((v) => [v, v]),
            ],
          },
          {
            name: "author" as const,
            label: "Tác giả",
            items: [
              ["", "Tất cả"],
              ...(author && !people.some((person) => person.id === author)
                ? [[String(author), "Tác giả đang chọn"]]
                : []),
              ...people.map((person) => [person.id, person.name]),
            ],
          },
        ]
      : []),
  ] as const
}

export const studioEditorRoleOptions = [
  { value: "editor", label: "Biên tập" },
  { value: "reviewer", label: "Duyệt" },
]

export const studioReferenceKindOptions = [
  { value: "character", label: "Nhân vật" },
  { value: "glossary", label: "Thuật ngữ" },
]

export const chapterFormats = [
  { value: "text", label: "Văn bản" },
  { value: "images", label: "Ảnh" },
  { value: "mixed", label: "Văn bản và ảnh" },
] satisfies {
  value: z.output<typeof chapterCreateFormSchema>["contentType"]
  label: string
}[]
