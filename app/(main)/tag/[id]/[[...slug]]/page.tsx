import { ReaderCatalog } from "@/features/reader/catalog"
import type { ReaderSearchParams } from "@/utils/reader-types"
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<ReaderSearchParams>
}) {
  const [{ id }, q] = await Promise.all([params, searchParams])
  return (
    <ReaderCatalog
      title={id}
      path={"/tag/" + encodeURIComponent(id)}
      params={{ ...q, tags: id }}
    />
  )
}
