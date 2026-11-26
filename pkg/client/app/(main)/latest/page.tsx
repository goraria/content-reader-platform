import { ReaderCatalog } from "@/features/reader/catalog"
export const metadata = { title: "Latest Updates" }

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const query = await searchParams
  return (
    <ReaderCatalog
      source="gorth"
      title="Latest Updates"
      path="/latest"
      params={query}
      gridClassName="gap-6"
    />
  )
}
