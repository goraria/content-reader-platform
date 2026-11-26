import { ReaderContributor } from "@/features/reader/contributor"
import type { ReaderSearchParams } from "@/utils/reader-types"
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>
  searchParams: Promise<ReaderSearchParams>
}) {
  const [{ handle }, q] = await Promise.all([params, searchParams])
  return <ReaderContributor identifier={handle} params={q} />
}
