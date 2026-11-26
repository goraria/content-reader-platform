import type { Publication } from "@/utils/reader-types"
import type { ReaderSource } from "@/queries/reader"

export function readerPath(path: string, source: ReaderSource = "gorth") {
  if (source === "gorth") return path
  const separator = path.includes("?") ? "&" : "?"
  return `${path}${separator}source=${source}`
}

export function publicationPath(
  item: Publication,
  source: ReaderSource = "gorth"
) {
  const params = new URLSearchParams({ [item.type]: item.id })
  if (source !== "gorth") params.set("source", source)
  return `/info?${params}`
}

export function readerPageHref(
  path: string,
  values: Record<string, string | string[] | undefined>,
  page: number
) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== "")
      params.set(key, Array.isArray(value) ? value.join(",") : value)
  }
  params.set("page", String(page))
  return `${path}?${params}`
}
