import "server-only"
import { sql } from "drizzle-orm"
import { type z } from "@gorth-com/structure/cores/zod"
import { editorInput } from "@/schemas/reader"
import { rawReaderRows, type ReaderActor, rawCheckReaderOwner, rawLockReaderActor } from "@/models/index"
import { rawAssertReaderWriteAllowed } from "@/services/reader-policy"
import { getDatabase } from "@/database"

export async function rawListReaderEditors(
  actor: ReaderActor,
  storyId: string,
  page = 1
) {
  await rawCheckReaderOwner(actor, storyId)
  return {
    data: await rawReaderRows(
      sql`SELECT r.id,r.user_id AS "userId",r.group_id AS "groupId",r.language_code AS language,r.role,coalesce(u.name,c.name) AS name FROM reader_editor r LEFT JOIN "user" u ON u.id=r.user_id LEFT JOIN contributor c ON c.id=r.group_id WHERE r.story_id=${storyId}::uuid ORDER BY r.language_code,r.id LIMIT 100 OFFSET ${(page - 1) * 100}`
    ),
  }
}

export async function rawManageReaderEditor(
  actor: ReaderActor,
  storyId: string,
  input: z.infer<typeof editorInput>
) {
  const v = editorInput.parse(input)
  await rawAssertReaderWriteAllowed(actor)
  return getDatabase().transaction(async (tx) => {
    await rawLockReaderActor(actor, tx)
    await rawCheckReaderOwner(actor, storyId, tx)
    if (v.remove) {
      await tx.execute(
        sql`DELETE FROM reader_editor WHERE story_id=${storyId}::uuid AND user_id IS NOT DISTINCT FROM ${v.userId ?? null}::uuid AND group_id IS NOT DISTINCT FROM ${v.groupId ?? null}::uuid AND language_code=${v.language}`
      )
      return { saved: true }
    }
    await tx.execute(
      sql`DELETE FROM reader_editor WHERE story_id=${storyId}::uuid AND user_id IS NOT DISTINCT FROM ${v.userId ?? null}::uuid AND group_id IS NOT DISTINCT FROM ${v.groupId ?? null}::uuid AND language_code=${v.language}`
    )
    await tx.execute(
      sql`INSERT INTO reader_editor(story_id,user_id,group_id,role,language_code) VALUES(${storyId}::uuid,${v.userId ?? null}::uuid,${v.groupId ?? null}::uuid,${v.role},${v.language})`
    )
    return { saved: true }
  })
}
