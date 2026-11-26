export function readerReadingPercent(
  type: "text" | "images" | "mixed",
  anchor: string,
  page: number,
  paragraphCount: number,
  pageCount: number
) {
  const text = Math.max(1, paragraphCount),
    images = Math.max(1, pageCount),
    n = Number(anchor.replace(/^p-/, "")),
    paragraph = Number.isFinite(n) ? Math.max(0, n) + 1 : 1
  const ratio =
    type === "images"
      ? page / images
      : type === "mixed"
        ? (anchor.startsWith("page-") ? text + page : paragraph) /
          (text + images)
        : paragraph / text
  return Math.max(0, Math.min(100, Math.round(ratio * 100)))
}
