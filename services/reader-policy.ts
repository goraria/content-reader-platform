import "server-only"
import { sql } from "drizzle-orm"
import { rawReaderPlatformRequest } from "@/services/reader-platform"
import { policyResult } from "@/schemas/reader"
import { rawReaderRows, rawReaderError, type ReaderActor } from "@/models/index"
export async function rawReaderPolicy(ids: string[], subjects: string[] = []) {
  const raw = await rawReaderPlatformRequest(
    "insightPolicy",
    "/insight/reader/policy",
    "POST",
    { resourceIds: ids, subjects }
  )
  const result = policyResult.safeParse(raw)
  if (!result.success) rawReaderError(503, "moderation_policy_unavailable")
  return result.data
}
export async function rawAssertReaderWriteAllowed(actor: ReaderActor) {
  const p = await rawReaderPolicy([], [actor.subject])
  if (p.restrictedSubjects.includes(actor.subject))
    rawReaderError(403, "account_restricted")
}
export async function rawFilterReaderPolicy<T extends Record<string, unknown>>(
  items: T[]
): Promise<T[]> {
  if (!items.length) return []
  const ids = items.map((v) => String(v.id)),
    owners = await rawReaderRows(
      sql`SELECT s.id,u.external_user_id FROM story s LEFT JOIN "user" u ON u.id=s.owner_user_id WHERE s.id IN (${sql.join(
        ids.map((id) => sql`${id}::uuid`),
        sql`,`
      )}) UNION ALL SELECT c.id,u.external_user_id FROM chapter c JOIN edition e ON e.id=c.edition_id JOIN story s ON s.id=e.story_id LEFT JOIN "user" u ON u.id=s.owner_user_id WHERE c.id IN (${sql.join(
        ids.map((id) => sql`${id}::uuid`),
        sql`,`
      )})`
    )
  const p = await rawReaderPolicy(ids, [
    ...new Set(
      owners.flatMap((o) =>
        o.external_user_id ? [String(o.external_user_id)] : []
      )
    ),
  ])
  return items.filter(
    (v) =>
      !p.removedResourceIds.includes(String(v.id)) &&
      !owners.some(
        (o) =>
          o.id === v.id &&
          p.restrictedSubjects.includes(String(o.external_user_id))
      )
  )
}
