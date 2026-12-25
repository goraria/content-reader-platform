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

export const overviewTrafficChartConfig = {
  visitors: {
    label: "Visitors",
  },
  desktop: {
    label: "Desktop",
    color: "var(--primary)",
  },
  mobile: {
    label: "Mobile",
    color: "var(--primary)",
  },
} as const;

export const overviewDocumentChartConfig = {
  desktop: {
    label: "Desktop",
    color: "var(--primary)",
  },
  mobile: {
    label: "Mobile",
    color: "var(--primary)",
  },
} as const;

export const overviewReviewerOptions = ["Eddie Lake", "Jamik Tashpulatov"].map(
  (value) => ({
    label: value,
    value,
  }),
);

export const overviewVisitorRangeOptions = [
  { value: "90d", label: "Last 3 months" },
  { value: "30d", label: "Last 30 days" },
  { value: "7d", label: "Last 7 days" },
];

export const overviewViewOptions = [
  { label: "Outline", value: "outline" },
  { label: "Past Performance", value: "past-performance" },
  { label: "Key Personnel", value: "key-personnel" },
  { label: "Focus Documents", value: "focus-documents" },
];

export const overviewDocumentTypeOptions = [
  { label: "Table of Contents", value: "Table of Contents" },
  { label: "Executive Summary", value: "Executive Summary" },
  {
    label: "Technical Approach",
    value: "Technical Approach",
  },
  { label: "Design", value: "Design" },
  { label: "Capabilities", value: "Capabilities" },
  { label: "Focus Documents", value: "Focus Documents" },
  { label: "Narrative", value: "Narrative" },
  { label: "Cover Page", value: "Cover Page" },
];

export const overviewDocumentStatusOptions = [
  { label: "Done", value: "Done" },
  { label: "In Progress", value: "In Progress" },
  { label: "Not Started", value: "Not Started" },
];

export const overviewDocumentReviewerOptions = [
  { label: "Eddie Lake", value: "Eddie Lake" },
  { label: "Jamik Tashpulatov", value: "Jamik Tashpulatov" },
  { label: "Emily Whalen", value: "Emily Whalen" },
];
