import "server-only"
import { sql } from "drizzle-orm"
import { rawReaderRows } from "@/models/index"

export async function rawListReaderTaxonomy(
  kind: "tag" | "genre" | "person" | "group",
  q = "",
  page = 1
) {
  const table = ["tag", "genre"].includes(kind) ? kind : "contributor"
  return {
    data: await rawReaderRows(
      sql`SELECT id,name,slug,${table === "contributor" ? sql`coalesce(biography,'')` : sql`coalesce(description,'')`} AS description FROM ${sql.identifier(table)} WHERE ${table === "contributor" ? sql`kind=${kind} AND deleted_at IS NULL AND` : sql``} strpos(lower(name),lower(${q}))>0 ORDER BY name,id LIMIT 40 OFFSET ${(page - 1) * 40}`
    ),
  }
}
