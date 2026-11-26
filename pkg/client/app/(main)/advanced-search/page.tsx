import { ReaderCatalog } from "@/features/reader/catalog"
export const metadata = { title: "Tìm kiếm nâng cao" }

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const query = await searchParams
  return (
    <ReaderCatalog
      source="gorth"
      title="Tìm kiếm nâng cao"
      path="/advanced-search"
      params={query}
      advanced
    />
  )
}
