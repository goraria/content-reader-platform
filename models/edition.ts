import "server-only"
import { sql } from "drizzle-orm"
import { getDatabase, type Database } from "@/database"
import { type z } from "@gorth-com/structure/cores/zod"
import { editionInput, editionUpdate } from "@/schemas/reader"
import { rawReaderRows, rawReaderError, type ReaderActor, rawCheckReaderOwner, rawLockReaderActor, type ReaderTransaction } from "@/models/index"
import { rawAssertReaderWriteAllowed } from "@/services/reader-policy"
import { rawTouchReaderMetadata } from "@/models/story"

export async function rawCreateReaderEdition(
  actor: ReaderActor,
  storyId: string,
  input: z.infer<typeof editionInput>
) {
  await rawAssertReaderWriteAllowed(actor)
  const v = editionInput.parse(input)
  return getDatabase().transaction(async (tx) => {
    await rawLockReaderActor(actor, tx)
    await rawCheckReaderOwner(actor, storyId, tx)
    if (v.groupId) {
      const [g] = await rawReaderRows(
        sql`SELECT id FROM contributor WHERE id=${v.groupId}::uuid AND kind='group' AND deleted_at IS NULL`,
        tx
      )
      if (!g) rawReaderError(404, "group_not_found")
    }
    const [e] = await rawReaderRows(
      sql`INSERT INTO edition(story_id,slug,title,language_code,type,translation_group_id,is_primary) VALUES(${storyId}::uuid,${v.slug},${v.title},${v.language},${v.type},${v.groupId}::uuid,NOT EXISTS(SELECT 1 FROM edition WHERE story_id=${storyId}::uuid AND deleted_at IS NULL)) RETURNING id`,
      tx
    )
    return e
  })
}

export async function rawUpdateReaderEdition(
  actor: ReaderActor,
  id: string,
  input: z.infer<typeof editionUpdate>
) {
  const v = editionUpdate.parse(input)
  await rawAssertReaderWriteAllowed(actor)
  return getDatabase().transaction(async (tx) => {
    await rawLockReaderActor(actor, tx)
    const e = await rawRequireEditionById(id, tx)
    await rawCheckReaderOwner(actor, String(e.story_id), tx)
    if (v.groupId) {
      const [g] = await rawReaderRows(
        sql`SELECT id FROM contributor WHERE id=${v.groupId}::uuid AND kind='group' AND deleted_at IS NULL`,
        tx
      )
      if (!g) rawReaderError(404, "group_not_found")
    }
    const root = await rawTouchReaderMetadata(
      tx,
      actor,
      String(e.story_id),
      v.version
    )
    await tx.execute(
      sql`UPDATE edition SET title=${v.title ?? e.title},slug=${v.slug ?? e.slug},language_code=${v.language ?? e.language_code},type=${v.type ?? e.type},translation_group_id=${v.groupId === undefined ? e.translation_group_id : v.groupId}::uuid,updated_at=clock_timestamp() WHERE id=${id}::uuid`
    )
    return { id, version: root.version }
  })
}

export async function rawRequireEditionById(
  id: string,
  tx: Pick<Database, "execute"> | ReaderTransaction = getDatabase()
) {
  const [e] = await rawReaderRows(
    sql`SELECT * FROM edition WHERE id=${id}::uuid AND deleted_at IS NULL`,
    tx
  )
  if (!e) rawReaderError(404, "edition_not_found")
  return e
}
