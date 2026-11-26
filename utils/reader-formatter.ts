export function formatReaderTimestamp(value: string) {
  const text = value.replace(" ", "T"),
    normalized = /[+-]\d{2}$/.test(text)
      ? text + ":00"
      : /(?:Z|[+-]\d{2}:?\d{2})$/i.test(text)
        ? text
        : text + "Z",
    date = new Date(normalized)
  return Number.isFinite(date.getTime()) ? date.toISOString() : value
}
export function formatReaderValue(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString()
  if (Array.isArray(value)) return value.map(formatReaderValue)
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [
        k,
        typeof v === "string" &&
        /(?:_at|At)$/.test(k) &&
        /^\d{4}-\d{2}-\d{2} /.test(v)
          ? formatReaderTimestamp(v)
          : formatReaderValue(v),
      ])
    )
  return value
}
export function cleanNovelText(text: string) {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .normalize("NFC")
}
