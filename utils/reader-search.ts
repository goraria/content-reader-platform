// Discovery bounds each indexed document. Preserve valid UTF-16 at the cut.
export function readerIndexText(value: unknown, limit: number) {
  return String(value ?? "")
    .slice(0, limit)
    .replace(/[\uD800-\uDBFF]$/u, "")
}
