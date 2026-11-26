import { notFound, redirect } from "next/navigation"
import { getPublication } from "@/services/reader"
import { publicationPath } from "@/lib/reader/navigation"

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const story = getPublication(id, "gorth")
  if (!story) notFound()
  redirect(publicationPath(story, "gorth"))
}
