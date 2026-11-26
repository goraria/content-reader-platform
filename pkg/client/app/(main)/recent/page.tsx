import { ReaderCatalog } from "@/features/reader/catalog"
export const metadata = { title: "Mới đăng" }

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const query = await searchParams
  return (
    <ReaderCatalog
      source="gorth"
      title="Mới đăng"
      path="/recent"
      params={{ sort: "created", ...query }}
    />
  )
}
