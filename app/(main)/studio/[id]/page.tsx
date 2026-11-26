import { ReaderStudioStory } from "@/features/reader/studio"
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <ReaderStudioStory id={id} />
}
