import "server-only"
import { and, asc, eq, isNull, sql } from "drizzle-orm"
import { getDatabase } from "@/database"
import { contributorsTable, genresTable, tagsTable } from "@/database/schema"

export async function rawListReaderTaxonomy(
  kind: "tag" | "genre" | "person" | "group",
  q = "",
  page = 1
) {
  const table = kind === "tag" ? tagsTable : kind === "genre" ? genresTable : contributorsTable
  const description = kind === "tag" ? tagsTable.description
    : kind === "genre" ? genresTable.description : contributorsTable.biography
  return {
    data: await getDatabase().select({ id: table.id, name: table.name, slug: table.slug,
      description: sql<string>`coalesce(${description}, '')`,
    }).from(table).where(and(
      kind === "person" || kind === "group" ? and(eq(contributorsTable.kind, kind), isNull(contributorsTable.deletedAt)) : undefined,
      sql`strpos(lower(${table.name}), lower(${q})) > 0`,
    )).orderBy(asc(table.name), asc(table.id)).limit(40).offset((page - 1) * 40),
  }
}
