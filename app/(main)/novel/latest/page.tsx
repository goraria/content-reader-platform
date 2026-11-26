import { ReaderCatalog } from "@/features/reader/catalog"
import type { ReaderSearchParams } from "@/utils/reader-types"
export const metadata = { title: "Tiểu thuyết mới cập nhật" }
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<ReaderSearchParams>
}) {
  const query = await searchParams
  return (
    <ReaderCatalog
      title="Tiểu thuyết mới cập nhật"
      path="/novel/latest"
      params={{ ...query, collection: "novel", sort: "updated" }}
      advanced
    />
  )
}
