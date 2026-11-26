import "server-only"
import { sql } from "drizzle-orm"
import { getDatabase, type Database } from "@/database"
import { type z } from "@gorth-com/structure/cores/zod"
import { volumeInput, volumeUpdate } from "@/schemas/reader"
import { rawReaderRows, rawCheckReaderEditor, type ReaderActor, rawCheckReaderOwner, rawLockReaderActor, rawReaderError, type ReaderTransaction } from "@/models/index"
import { rawRequireEditionById } from "@/models/edition"
import { rawAssertReaderWriteAllowed } from "@/services/reader-policy"
import { rawTouchReaderMetadata } from "@/models/story"

export async function rawCreateReaderVolume(
  actor: ReaderActor,
  editionId: string,
  input: z.infer<typeof volumeInput>
) {
  await rawAssertReaderWriteAllowed(actor)
  const v = volumeInput.parse(input)
  return getDatabase().transaction(async (tx) => {
    const e = await rawRequireEditionById(editionId, tx)
    await rawCheckReaderOwner(actor, String(e.story_id), tx)
    const [row] = await rawReaderRows(
      sql`INSERT INTO volume(edition_id,number,sort_order,title) VALUES(${editionId}::uuid,${v.number},${v.sortOrder},${v.title}) RETURNING id`,
      tx
    )
    return row
  })
}

export async function rawUpdateReaderVolume(
  actor: ReaderActor,
  id: string,
  input: z.infer<typeof volumeUpdate>
) {
  const v = volumeUpdate.parse(input)
  await rawAssertReaderWriteAllowed(actor)
  return getDatabase().transaction(async (tx) => {
    await rawLockReaderActor(actor, tx)
    const volume = await rawRequireVolumeById(id, tx),
      e = await rawRequireEditionById(String(volume.edition_id), tx)
    await rawCheckReaderOwner(actor, String(e.story_id), tx)
    const root = await rawTouchReaderMetadata(
      tx,
      actor,
      String(e.story_id),
      v.version
    )
    await tx.execute(
      sql`UPDATE volume SET title=${v.title ?? volume.title},number=${v.number ?? volume.number},sort_order=${v.sortOrder ?? volume.sort_order},updated_at=clock_timestamp() WHERE id=${id}::uuid`
    )
    return { id, version: root.version }
  })
}

export async function rawListReaderVolumes(
  actor: ReaderActor,
  editionId: string,
  page = 1
) {
  const e = await rawRequireEditionById(editionId)
  await rawCheckReaderEditor(
    actor,
    String(e.story_id),
    String(e.language_code),
    false,
    undefined,
    e.translation_group_id ? String(e.translation_group_id) : null
  )
  return {
    data: await rawReaderRows(
      sql`SELECT id,number,title,sort_order AS "sortOrder" FROM volume WHERE edition_id=${editionId}::uuid ORDER BY sort_order,id LIMIT 100 OFFSET ${(page - 1) * 100}`
    ),
  }
}

export async function rawRequireVolumeById(
  id: string,
  tx: Pick<Database, "execute"> | ReaderTransaction = getDatabase()
) {
  const [v] = await rawReaderRows(
    sql`SELECT * FROM volume WHERE id=${id}::uuid`,
    tx
  )
  if (!v) rawReaderError(404, "volume_not_found")
  return v
}
