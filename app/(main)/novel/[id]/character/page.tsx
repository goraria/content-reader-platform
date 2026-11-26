import { NovelReference } from "@/features/reader/novel-reference"
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <NovelReference storyId={id} section="characters" />
}
