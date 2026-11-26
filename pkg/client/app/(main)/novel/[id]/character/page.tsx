import { notFound } from "next/navigation"
import { getPublication } from "@/services/reader"
import { isNovel, type ReaderSearchParams } from "@/lib/reader/types"
import { NovelReference } from "@/features/reader/novel-reference"
export const metadata = { title: "Nhân vật" }
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<ReaderSearchParams>
}) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const source = query.source === "moetruyen" ? "moetruyen" : "gorth"
  const story = getPublication(id, source)
  if (!story || !isNovel(story.type)) notFound()
  return (
    <NovelReference
      key={story.id}
      story={story}
      source={source}
      section="characters"
    />
  )
}
