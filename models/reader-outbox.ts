import "server-only"
import {and,asc,desc,eq,gt,inArray,isNull,lt,lte,max,ne,or,sql} from "drizzle-orm"
import {chaptersTable as c,editionsTable as e,storiesTable as s,readerOutboxTable as o,novelChapterRevisionsTable as nr,chapterContentsTable as cc,readingProgressTable as rp,userTable as u} from "@/database/schema"
import { getDatabase } from "@/database"
import { rawReaderRows,rawReaderColumns } from "@/models/index"
import {rawPublicReaderStory,rawPublicReaderChapter} from "@/models/story"
import { rawReaderPlatformRequest } from "@/services/reader-platform"
import { rawFilterReaderPolicy } from "@/services/reader-policy"
import { appUrl } from "@/utils/environment"
import { readerIndexText } from "@/utils/reader-search"
export async function rawDispatchReaderEvents(onlyIds?: string[]) {
  if (onlyIds?.length === 0) return { claimed: 0, delivered: 0, failed: 0 }
  await rawPublishReaderScheduled(onlyIds)
  return dispatchReaderOutbox(onlyIds)
}
export async function rawPublishReaderScheduled(onlyIds?: string[]) {
  if (onlyIds?.length === 0) return { published: 0 }
  return getDatabase().transaction(async (tx) => {
    const picked = await tx.select({id:c.id}).from(c).innerJoin(e,eq(e.id,c.editionId)).innerJoin(s,eq(s.id,e.storyId)).where(and(eq(c.status,"scheduled"),lte(c.availableAt,sql`clock_timestamp()`),isNull(c.deletedAt),isNull(e.deletedAt),rawPublicReaderStory(),onlyIds?inArray(c.id,onlyIds):undefined)).orderBy(asc(c.availableAt),asc(c.id)).limit(25).for("update",{of:c,skipLocked:true})
    const due = picked.length ? await tx.update(c).set({status:"published",publishedAt:sql`clock_timestamp()`,version:sql`${c.version}+1`,updatedAt:sql`clock_timestamp()`}).where(inArray(c.id,picked.map(row=>row.id))).returning({id:c.id,version:c.version,reviewed_by_user_id:c.reviewedByUserId}) : []
    for (const chapter of due) {
      await tx.insert(o).values({resourceType:"chapter",resourceId:chapter.id,eventType:"chapter.published",actorId:chapter.reviewed_by_user_id,revision:chapter.version}).onConflictDoNothing()
      await tx.update(nr).set({status:"published"}).where(and(eq(nr.chapterId,chapter.id),eq(nr.revisionNumber,tx.select({value:max(nr.revisionNumber)}).from(nr).where(eq(nr.chapterId,chapter.id)))))
    }
    return { published: due.length }
  })
}
async function dispatchReaderOutbox(onlyIds?: string[]) {
  const lease = crypto.randomUUID(),
    jobs = await getDatabase().transaction(async tx=>{
      const picked=await tx.select({id:o.id}).from(o).where(and(ne(o.status,"delivered"),lt(o.attempts,20),lte(o.availableAt,sql`clock_timestamp()`),or(isNull(o.leaseUntil),lt(o.leaseUntil,sql`clock_timestamp()`)),onlyIds?inArray(o.resourceId,onlyIds):undefined)).orderBy(asc(o.createdAt),asc(o.id)).limit(1).for("update",{skipLocked:true})
      if(!picked.length)return []
      return rawReaderRows(tx.update(o).set({status:"processing",leaseToken:lease,leaseUntil:sql`clock_timestamp()+interval '180 seconds'`,attempts:sql`${o.attempts}+1`}).where(eq(o.id,picked[0].id)).returning(rawReaderColumns(o)))
    })
  let delivered = 0,
    failed = 0
  for (const job of jobs) {
    try {
      let stage = String(job.stage),
        cursor = job.notification_cursor
      if (stage === "insight") {
        await rawReaderPlatformRequest(
          "insight",
          "/insight/reader/event",
          "POST",
          {
            idempotencyKey: job.id,
            name: job.event_type,
            resourceId: job.resource_id,
            occurredAt: job.created_at,
          }
        )
        stage = "discovery"
      } else if (stage === "discovery") {
        const [document] = await rawReaderRows(job.resource_type === "story"
          ? getDatabase().select({id:s.id,title:s.title,content:s.description,version:s.version,created_at:s.createdAt,updated_at:s.updatedAt,visible:rawPublicReaderStory()}).from(s).where(eq(s.id,String(job.resource_id)))
          : getDatabase().select({id:c.id,title:sql`${s.title}||' — '||coalesce(${c.title},${c.number})`,content:cc.text,version:c.version,created_at:c.createdAt,updated_at:c.updatedAt,visible:and(rawPublicReaderStory(),isNull(e.deletedAt),rawPublicReaderChapter())!}).from(c).innerJoin(e,eq(e.id,c.editionId)).innerJoin(s,eq(s.id,e.storyId)).leftJoin(cc,eq(cc.chapterId,c.id)).where(eq(c.id,String(job.resource_id))))
        if (document) {
          const [event] = await getDatabase().select({id:o.id}).from(o).where(and(eq(o.resourceType,String(job.resource_type)),eq(o.resourceId,String(job.resource_id)))).orderBy(desc(o.revision),desc(o.createdAt),desc(o.id)).limit(1)
          await rawReaderPlatformRequest("discovery", "/discovery/sync", "POST", [
            {
              id: event.id,
              resourceType: job.resource_type,
              resourceId: job.resource_id,
              revision: Number(document.version),
              operation: document.visible ? "upsert" : "delete",
              ...(document.visible
                ? {
                    document: {
                      title: readerIndexText(document.title, 500),
                      content: readerIndexText(document.content, 50000),
                      visibility: "private",
                      sourceCreatedAt: document.created_at,
                      sourceUpdatedAt: document.updated_at,
                    },
                  }
                : {}),
            },
          ])
        }
        stage = "notification"
      } else if (stage === "notification") {
        if (
          job.event_type === "chapter.published" &&
          (await rawFilterReaderPolicy([{ id: job.resource_id }])).length
        ) {
          const recipients = await getDatabase().select({id:u.id,external_user_id:u.externalUserId,name:u.name,email:u.email,chapter_id:c.id}).from(c).innerJoin(e,eq(e.id,c.editionId)).innerJoin(s,eq(s.id,e.storyId)).innerJoin(rp,and(eq(rp.storyId,s.id),eq(rp.inLibrary,true))).innerJoin(u,eq(u.id,rp.userId)).where(and(eq(c.id,String(job.resource_id)),rawPublicReaderChapter(),isNull(e.deletedAt),rawPublicReaderStory(),inArray(s.rating,["everyone","teen"]),eq(u.status,"active"),eq(u.ssoStatus,"active"),isNull(u.deletedAt),gt(u.id,String(cursor??"00000000-0000-0000-0000-000000000000")))).orderBy(asc(u.id)).limit(8)
          await Promise.all(
            recipients.map((r) =>
              rawReaderPlatformRequest(
                "notification",
                "/notification/event",
                "POST",
                {
                  recipientExternalUserId: r.external_user_id,
                  recipientProfile: { name: r.name, email: r.email },
                  deduplicationKey: String(job.id) + ":" + r.id,
                  type: "reader.chapter",
                  title: "Chương mới",
                  body: "Mở GorDex để đọc chương mới trong thư viện.",
                  actionUrl: new URL("/chapter/" + r.chapter_id, appUrl).href,
                  resourceType: "chapter",
                  resourceId: job.resource_id,
                  channels: ["email", "push", "web_push"],
                  payload: {},
                }
              )
            )
          )
          if (recipients.length === 8) cursor = recipients.at(-1)!.id
          else stage = "done"
        } else stage = "done"
      }
      const complete = stage === "done"
      await getDatabase().update(o).set({stage,notificationCursor:cursor?String(cursor):null,status:complete?"delivered":"pending",attempts:0,completedAt:complete?new Date():null,leaseToken:null,leaseUntil:null,lastError:null,availableAt:sql`clock_timestamp()`}).where(and(eq(o.id,String(job.id)),eq(o.leaseToken,lease)))
      if (complete) delivered++
    } catch {
      await getDatabase().update(o).set({status:"failed",lastError:"platform_unavailable",availableAt:sql`clock_timestamp()+${Math.min(3600,2**Math.min(Number(job.attempts),12))}*interval '1 second'`,leaseToken:null,leaseUntil:null}).where(and(eq(o.id,String(job.id)),eq(o.leaseToken,lease)))
      failed++
    }
  }
  return { claimed: jobs.length, delivered, failed }
}
