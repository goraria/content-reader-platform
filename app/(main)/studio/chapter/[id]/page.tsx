import { ReaderStudioChapter } from "@/features/reader/studio"
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <ReaderStudioChapter id={id} />
}
