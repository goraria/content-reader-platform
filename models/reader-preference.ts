import "server-only"
import { sql } from "drizzle-orm"
import { type z } from "@gorth-com/structure/cores/zod"
import { preferenceInput } from "@/schemas/reader"
import { rawReaderRows, rawReaderError, type ReaderActor } from "@/models/index"

export async function rawGetReaderPreference(actor: ReaderActor) {
  const [r] = await rawReaderRows(
    sql`SELECT version,metadata FROM reader_preference WHERE user_id=${actor.id}::uuid`
  )
  return preferenceInput
    .strip()
    .parse({ ...((r?.metadata as object) ?? {}), version: r?.version ?? 0 })
}

export async function rawSaveReaderPreference(
  actor: ReaderActor,
  input: z.infer<typeof preferenceInput>
) {
  const v = preferenceInput.parse(input),
    { version, ...metadata } = v
  const [inserted] = await rawReaderRows(
    sql`INSERT INTO reader_preference(user_id,preferred_language_code,data_saver,metadata) SELECT ${actor.id}::uuid,${v.language},${v.dataSaver},${JSON.stringify(metadata)}::jsonb WHERE ${version === 0} ON CONFLICT(user_id) DO NOTHING RETURNING version`
  )
  if (inserted) return { ...metadata, version: inserted.version }
  const [updated] = await rawReaderRows(
    sql`UPDATE reader_preference SET metadata=${JSON.stringify(metadata)}::jsonb,preferred_language_code=${v.language},data_saver=${v.dataSaver},version=version+1,updated_at=clock_timestamp() WHERE user_id=${actor.id}::uuid AND version=${version} RETURNING version`
  )
  if (!updated) rawReaderError(409, "preference_version_conflict")
  return { ...metadata, version: updated.version }
}

export async function hasReaderPreferenceByUserIdWithMatureAccess(userId?: string) {
  if (!userId) return false
  const [p] = await rawReaderRows(
    sql`SELECT 1 FROM reader_preference WHERE user_id=${userId}::uuid AND metadata->>'showMature'='true' AND metadata->>'adultConfirmed'='true'`
  )
  return Boolean(p)
}
