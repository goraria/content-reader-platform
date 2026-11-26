import { notFound } from "next/navigation"
import { ReaderCatalog } from "@/features/reader/catalog"
import { readerGenres, readerTags } from "@/services/reader"

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; slug?: string[] }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const tag = [...readerGenres, ...readerTags].find(
    (value) => value.toLowerCase() === id.toLowerCase()
  )
  if (!tag) notFound()
  return (
    <ReaderCatalog
      title={tag}
      path={`/tag/${encodeURIComponent(tag)}`}
      params={{ ...query, tags: tag }}
    />
  )
}
