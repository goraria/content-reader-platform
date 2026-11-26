import { ReaderLibraries } from "@/features/reader/libraries"

export const metadata = { title: "Libraries" }

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ library?: string }>
}) {
  const { library } = await searchParams
  return <ReaderLibraries selectedId={library} />
}
