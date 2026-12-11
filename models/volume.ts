import "server-only"
import { asc, eq, sql } from "drizzle-orm"
import { getDatabase, type Database } from "@/database"
import { volumesTable as table } from "@/database/schema"
import { type z } from "@gorth-com/structure/cores/zod"
import { volumeInput, volumeUpdate } from "@/schemas/reader"
import { rawCheckReaderEditor, type ReaderActor, rawCheckReaderOwner, rawLockReaderActor, rawReaderError, type ReaderTransaction } from "@/models/index"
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
    const [row] = await tx.insert(table).values({ editionId, number: v.number,
      sortOrder: v.sortOrder, title: v.title }).returning({ id: table.id })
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
    await tx.update(table).set({ title: v.title ?? volume.title,
      number: v.number ?? volume.number, sortOrder: v.sortOrder ?? volume.sort_order,
      updatedAt: sql`clock_timestamp()`,
    }).where(eq(table.id, id))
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
    data: await getDatabase().select({ id: table.id, number: table.number, title: table.title,
      sortOrder: table.sortOrder,
    }).from(table).where(eq(table.editionId, editionId)).orderBy(asc(table.sortOrder), asc(table.id))
      .limit(100).offset((page - 1) * 100),
  }
}

export async function rawRequireVolumeById(
  id: string,
  tx: Pick<Database, "select"> | ReaderTransaction = getDatabase()
) {
  const [v] = await tx.select({ id: table.id, edition_id: table.editionId,
    number: table.number, sort_order: table.sortOrder, title: table.title,
    description: table.description, cover_image: table.coverImage,
    published_at: table.publishedAt, created_at: table.createdAt, updated_at: table.updatedAt,
  }).from(table).where(eq(table.id, id))
  if (!v) rawReaderError(404, "volume_not_found")
  return v
}
