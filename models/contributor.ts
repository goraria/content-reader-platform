import "server-only"
import { sql } from "drizzle-orm"
import { rawReaderRows, rawReaderError } from "@/models/index"

export async function rawGetReaderContributor(identifier: string) {
  const [c] = await rawReaderRows(
    sql`SELECT id,name,slug,kind,coalesce(biography,'') AS description FROM contributor WHERE deleted_at IS NULL AND (id::text=${identifier} OR slug=${identifier})`
  )
  if (!c) rawReaderError(404, "contributor_not_found")
  return c
}
