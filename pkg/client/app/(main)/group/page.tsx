import { ReaderGroups } from "@/features/reader/groups"
export const metadata = { title: "Nhóm dịch" }

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const query = await searchParams
  return <ReaderGroups source="gorth" query={String(query.q ?? "")} />
}
