import { ReaderCatalog } from "@/features/reader/catalog"
import type { ReaderSearchParams } from "@/utils/reader-types"
export const metadata = { title: "Manga & truyện tranh" }
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<ReaderSearchParams>
}) {
  const query = await searchParams
  return (
    <ReaderCatalog
      title="Manga & truyện tranh"
      path="/manga"
      params={{ ...query, collection: "manga" }}
      advanced
    />
  )
}
