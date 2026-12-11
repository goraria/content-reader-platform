import { ReaderLibrary } from "@/features/reader/library"

export const metadata = { title: "Libraries" }

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ library?: string }>
}) {
  const { library } = await searchParams
  return <ReaderLibrary browse category={library} />
}
