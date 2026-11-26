import { notFound } from "next/navigation"
import { readerId } from "@/schemas/reader"
import { ReaderChapter } from "@/features/reader/chapter"
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  if (!readerId.safeParse(id).success) notFound()
  return <ReaderChapter id={id} />
}
