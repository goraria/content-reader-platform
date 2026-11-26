import { notFound, redirect } from "next/navigation"
import { readerId } from "@/schemas/reader"
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  if (!readerId.safeParse(id).success) notFound()
  redirect("/info?story=" + id)
}
