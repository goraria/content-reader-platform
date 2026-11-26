import { notFound } from "next/navigation"
import { ReaderChapter } from "@/features/reader/chapter"
import { getChapter } from "@/services/reader"

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const source = query.source === "moetruyen" ? "moetruyen" : "gorth"
  const data = getChapter(id, source)
  if (!data) notFound()
  return {
    title: `${data.publication.title} · Chương ${data.chapter.number}`,
    description: data.publication.description,
  }
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; slug?: string[] }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const source = query.source === "moetruyen" ? "moetruyen" : "gorth"
  const result = getChapter(id, source)
  if (!result) notFound()
  return <ReaderChapter key={id} {...result} source={source} />
}
