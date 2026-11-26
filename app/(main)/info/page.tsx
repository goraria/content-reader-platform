import { notFound } from "next/navigation"
import { ReaderPublication } from "@/features/reader/publication"
import { publicationKinds, type ReaderSearchParams } from "@/utils/reader-types"
import { readerId } from "@/schemas/reader"
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<ReaderSearchParams>
}) {
  const q = await searchParams
  if (q.source && q.source !== "gorth")
    return (
      <p>
        Nguồn này chưa được tích hợp. Chỉ hiển thị nội dung GorDex đã được phép
        xuất bản.
      </p>
    )
  const id = q.story ?? publicationKinds.map((k) => q[k]).find(Boolean)
  if (typeof id !== "string" || !readerId.safeParse(id).success) notFound()
  return (
    <ReaderPublication
      key={id}
      id={id}
      initialEditionId={typeof q.edition === "string" ? q.edition : undefined}
    />
  )
}
