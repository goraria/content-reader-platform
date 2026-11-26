import Link from "next/link"
import { Input } from "@gorth/primitive/default/input"
import { Button } from "@gorth/primitive/custom/button"
import { Badge } from "@gorth/primitive/custom/badge"
import { Users, Search } from "@gorth/primitive/cores/lucide"
import {
  publicationGroups,
  getPublications,
  type ReaderSource,
} from "@/services/reader"
import { PageHeading } from "@/components/reader/page-heading"
import { readerPath } from "@/lib/reader/navigation"

export function ReaderGroups({
  source = "gorth",
  query = "",
}: {
  source?: ReaderSource
  query?: string
}) {
  const groups = publicationGroups.filter((group) =>
    group.name.toLowerCase().includes(query.toLowerCase())
  )
  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        title="Nhóm dịch"
        description="Những người mang câu chuyện đến gần bạn hơn."
      />
      <form action={readerPath("/group", source)} className="flex gap-2">
        <Input
          name="q"
          aria-label="Tên nhóm dịch"
          defaultValue={query}
          placeholder="Tìm nhóm dịch..."
        />
        <Button type="submit">
          <Search />
          Tìm kiếm
        </Button>
      </form>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((group) => (
          <Link
            key={group.id}
            href={readerPath(`/group/${group.id}/${group.slug}`, source)}
            className="flex flex-col gap-4 rounded-xl border p-5 transition-colors hover:bg-primary/10"
          >
            <span className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Users />
            </span>
            <h2 className="text-lg font-semibold">{group.name}</h2>
            <p className="text-sm leading-6 text-muted-foreground">
              {group.description}
            </p>
            <Badge variant="secondary" className="self-start">
              {
                getPublications(source).filter((item) =>
                  item.groups.some((value) => value.id === group.id)
                ).length
              }{" "}
              truyện
            </Badge>
          </Link>
        ))}
      </div>
      {!groups.length && (
        <p className="py-12 text-center text-muted-foreground">
          Không tìm thấy nhóm dịch.
        </p>
      )}
    </div>
  )
}
