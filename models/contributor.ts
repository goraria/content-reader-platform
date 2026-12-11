import "server-only"
import { and, eq, isNull, or, sql } from "drizzle-orm"
import { getDatabase } from "@/database"
import { contributorsTable as table } from "@/database/schema"
import { rawReaderError } from "@/models/index"

export async function rawGetReaderContributor(identifier: string) {
  const [c] = await getDatabase().select({
    id: table.id, name: table.name, slug: table.slug, kind: table.kind,
    description: sql<string>`coalesce(${table.biography}, '')`,
  }).from(table).where(and(isNull(table.deletedAt), or(
    eq(sql<string>`${table.id}::text`, identifier), eq(table.slug, identifier),
  )))
  if (!c) rawReaderError(404, "contributor_not_found")
  return c
}
