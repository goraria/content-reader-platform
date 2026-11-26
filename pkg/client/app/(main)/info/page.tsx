import { notFound } from "next/navigation"
import { getPublication, getEditions } from "@/services/reader"
import { ReaderPublication } from "@/features/reader/publication"
import {
  publicationKinds,
  type ReaderSearchParams,
} from "@/lib/reader/types"

function resolveInfo(query: ReaderSearchParams) {
  const kind = publicationKinds.find((value) => typeof query[value] === "string")
  if (!kind) notFound()
  const id = query[kind]
  if (typeof id !== "string") notFound()
  const source = query.source === "moetruyen" ? "moetruyen" : "gorth"
  const story = getPublication(id, source)
  if (!story || story.type !== kind) notFound()
  const edition = typeof query.edition === "string" ? query.edition : undefined
  if (edition && !getEditions(story).some((item) => item.id === edition))
    notFound()
  return { story, source, edition } as const
}
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<ReaderSearchParams>
}) {
  const { story } = resolveInfo(await searchParams)
  return { title: story.title, description: story.description }
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<ReaderSearchParams>
}) {
  const { story, source, edition } = resolveInfo(await searchParams)
  return (
    <ReaderPublication
      key={story.id + (edition ?? "")}
      item={story}
      source={source}
      initialEditionId={edition}
    />
  )
}
