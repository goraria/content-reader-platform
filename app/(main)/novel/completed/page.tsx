import { ReaderCatalog } from "@/features/reader/catalog"
import type { ReaderSearchParams } from "@/utils/reader-types"
export const metadata = { title: "Tiểu thuyết đã hoàn thành" }
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<ReaderSearchParams>
}) {
  const query = await searchParams
  return (
    <ReaderCatalog
      title="Tiểu thuyết đã hoàn thành"
      path="/novel/completed"
      params={{ ...query, collection: "novel", status: "completed" }}
      advanced
    />
  )
}
