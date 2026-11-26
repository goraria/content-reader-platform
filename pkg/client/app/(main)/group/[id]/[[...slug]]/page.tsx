import { notFound } from "next/navigation"
import { ReaderCatalog } from "@/features/reader/catalog"
import { publicationGroups } from "@/services/reader"

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; slug?: string[] }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const source = query.source === "moetruyen" ? "moetruyen" : "gorth"
  const group = publicationGroups.find((item) => item.id === id)
  if (!group) notFound()
  return (
    <ReaderCatalog
      source={source}
      title={group.name}
      description={group.description}
      path={`/group/${id}`}
      params={{ ...query, group: id }}
    />
  )
}
