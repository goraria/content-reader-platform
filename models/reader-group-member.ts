import "server-only"
import { sql } from "drizzle-orm"
import type { z } from "@gorth-com/structure/cores/zod"
import { getDatabase } from "@/database"
import { groupInput, groupMemberInput } from "@/schemas/reader"
import { rawReaderRows, rawReaderError, rawLockReaderActor, type ReaderActor } from "@/models/index"
import { rawAssertReaderWriteAllowed } from "@/services/reader-policy"
export async function rawListReaderGroups(actor: ReaderActor) {
  return {
    data: await rawReaderRows(
      sql`SELECT c.id,c.name,c.owner_user_id AS "ownerId",m.role FROM contributor c JOIN reader_group_member m ON m.group_id=c.id WHERE m.user_id=${actor.id}::uuid AND c.kind='group' AND c.deleted_at IS NULL ORDER BY c.name,c.id LIMIT 100`
    ),
  }
}
export async function rawCreateReaderGroup(
  actor: ReaderActor,
  input: z.infer<typeof groupInput>
) {
  await rawAssertReaderWriteAllowed(actor)
  const v = groupInput.parse(input)
  return getDatabase().transaction(async (tx) => {
    await rawLockReaderActor(actor, tx)
    const [g] = await rawReaderRows(
      sql`INSERT INTO contributor(owner_user_id,kind,name,slug,biography) VALUES(${actor.id}::uuid,'group',${v.name},${v.slug},${v.description}) RETURNING id`,
      tx
    )
    await tx.execute(
      sql`INSERT INTO reader_group_member(group_id,user_id,role) VALUES(${g.id}::uuid,${actor.id}::uuid,'owner')`
    )
    return g
  })
}
export async function rawListReaderGroupMembers(
  actor: ReaderActor,
  id: string,
  page = 1
) {
  const [g] = await rawReaderRows(
    sql`SELECT role FROM reader_group_member WHERE group_id=${id}::uuid AND user_id=${actor.id}::uuid`
  )
  if (!g && !actor.isAdmin) rawReaderError(403, "group_membership_required")
  return {
    permissions: {
      manage: actor.isAdmin || ["owner", "manager"].includes(String(g?.role)),
      manageManagers: actor.isAdmin || g?.role === "owner",
    },
    data: await rawReaderRows(
      sql`SELECT u.id,u.name,u.image,m.role FROM reader_group_member m JOIN "user" u ON u.id=m.user_id WHERE m.group_id=${id}::uuid ORDER BY m.role,u.name,u.id LIMIT 100 OFFSET ${(page - 1) * 100}`
    ),
  }
}
export async function rawManageReaderGroupMember(
  actor: ReaderActor,
  id: string,
  input: z.infer<typeof groupMemberInput>
) {
  await rawAssertReaderWriteAllowed(actor)
  const v = groupMemberInput.parse(input)
  return getDatabase().transaction(async (tx) => {
    await rawLockReaderActor(actor, tx)
    const [g] = await rawReaderRows(
      sql`SELECT owner_user_id FROM contributor WHERE id=${id}::uuid AND kind='group' AND deleted_at IS NULL FOR UPDATE`,
      tx
    )
    if (!g) rawReaderError(404, "group_not_found")
    if (!actor.isAdmin && g.owner_user_id !== actor.id) {
      const [manager] = await rawReaderRows(
        sql`SELECT role FROM reader_group_member WHERE group_id=${id}::uuid AND user_id=${actor.id}::uuid`,
        tx
      )
      const [target] = await rawReaderRows(
        sql`SELECT role FROM reader_group_member WHERE group_id=${id}::uuid AND user_id=${v.userId}::uuid`,
        tx
      )
      if (
        manager?.role !== "manager" ||
        v.role === "manager" ||
        ["manager", "owner"].includes(String(target?.role))
      )
        rawReaderError(403, "group_manager_scope_required")
    }
    if (v.userId === g.owner_user_id)
      rawReaderError(409, "cannot_remove_group_owner")
    if (v.remove)
      await tx.execute(
        sql`DELETE FROM reader_group_member WHERE group_id=${id}::uuid AND user_id=${v.userId}::uuid`
      )
    else
      await tx.execute(
        sql`INSERT INTO reader_group_member(group_id,user_id,role) VALUES(${id}::uuid,${v.userId}::uuid,${v.role}) ON CONFLICT(group_id,user_id) DO UPDATE SET role=EXCLUDED.role`
      )
    return { saved: true }
  })
}
