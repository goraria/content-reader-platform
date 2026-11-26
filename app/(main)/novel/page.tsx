import { ReaderCatalog } from "@/features/reader/catalog"
import type { ReaderSearchParams } from "@/utils/reader-types"
export const metadata = { title: "Tiểu thuyết" }
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<ReaderSearchParams>
}) {
  const query = await searchParams
  return (
    <ReaderCatalog
      title="Tiểu thuyết"
      path="/novel"
      params={{ ...query, collection: "novel" }}
      advanced
    />
  )
}
