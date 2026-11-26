import { ReaderContributor } from "@/features/reader/contributor"
import type { ReaderSearchParams } from "@/utils/reader-types"
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<ReaderSearchParams>
}) {
  const [{ id }, q] = await Promise.all([params, searchParams])
  return <ReaderContributor identifier={id} group params={q} />
}
