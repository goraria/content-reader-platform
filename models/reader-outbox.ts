import "server-only"
import { sql } from "drizzle-orm"
import { getDatabase } from "@/database"
import { rawReaderRows, rawReaderPublicSql } from "@/models/index"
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
    const due = await rawReaderRows(
      sql`WITH due AS (SELECT c.id FROM chapter c JOIN edition e ON e.id=c.edition_id JOIN story s ON s.id=e.story_id WHERE c.status='scheduled' AND c.available_at<=clock_timestamp() AND c.deleted_at IS NULL AND e.deleted_at IS NULL AND ${rawReaderPublicSql()} ${
        onlyIds
          ? sql`AND c.id IN (${sql.join(
              onlyIds.map((id) => sql`${id}::uuid`),
              sql`,`
            )})`
          : sql``
      } ORDER BY c.available_at,c.id FOR UPDATE OF c SKIP LOCKED LIMIT 25) UPDATE chapter c SET status='published',published_at=clock_timestamp(),version=version+1,updated_at=clock_timestamp() FROM due WHERE c.id=due.id RETURNING c.id,c.version,c.reviewed_by_user_id`,
      tx
    )
    for (const c of due) {
      await tx.execute(
        sql`INSERT INTO reader_outbox(resource_type,resource_id,event_type,actor_id,revision) VALUES('chapter',${c.id}::uuid,'chapter.published',${c.reviewed_by_user_id}::uuid,${c.version}) ON CONFLICT DO NOTHING`
      )
      await tx.execute(
        sql`UPDATE novel_chapter_revision SET status='published' WHERE chapter_id=${c.id}::uuid AND revision_number=(SELECT max(revision_number) FROM novel_chapter_revision WHERE chapter_id=${c.id}::uuid)`
      )
    }
    return { published: due.length }
  })
}
async function dispatchReaderOutbox(onlyIds?: string[]) {
  const lease = crypto.randomUUID(),
    jobs = await rawReaderRows(
      sql`WITH picked AS(SELECT id FROM reader_outbox WHERE status<>'delivered' AND attempts<20 AND available_at<=clock_timestamp() AND (lease_until IS NULL OR lease_until<clock_timestamp()) ${
        onlyIds
          ? sql`AND resource_id IN (${sql.join(
              onlyIds.map((id) => sql`${id}::uuid`),
              sql`,`
            )})`
          : sql``
      } ORDER BY created_at,id FOR UPDATE SKIP LOCKED LIMIT 1) UPDATE reader_outbox o SET status='processing',lease_token=${lease}::uuid,lease_until=clock_timestamp()+interval '180 seconds',attempts=attempts+1 FROM picked WHERE o.id=picked.id RETURNING o.*`
    )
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
        const [s] = await rawReaderRows(
          job.resource_type === "story"
            ? sql`SELECT s.id,s.title,s.description AS content,s.version,s.created_at,s.updated_at,${rawReaderPublicSql()} AS visible FROM story s WHERE s.id=${job.resource_id}::uuid`
            : sql`SELECT c.id,s.title||' — '||coalesce(c.title,c.number) AS title,cc.text AS content,c.version,c.created_at,c.updated_at,(${rawReaderPublicSql()} AND e.deleted_at IS NULL AND c.deleted_at IS NULL AND c.status='published' AND c.available_at<=clock_timestamp() AND NOT c.is_premium) AS visible FROM chapter c JOIN edition e ON e.id=c.edition_id JOIN story s ON s.id=e.story_id LEFT JOIN chapter_content cc ON cc.chapter_id=c.id WHERE c.id=${job.resource_id}::uuid`
        )
        if (s) {
          const [event] = await rawReaderRows(
            sql`SELECT id FROM reader_outbox WHERE resource_type=${job.resource_type} AND resource_id=${job.resource_id}::uuid ORDER BY revision DESC,created_at DESC,id DESC LIMIT 1`
          )
          await rawReaderPlatformRequest("discovery", "/discovery/sync", "POST", [
            {
              id: event.id,
              resourceType: job.resource_type,
              resourceId: job.resource_id,
              revision: Number(s.version),
              operation: s.visible ? "upsert" : "delete",
              ...(s.visible
                ? {
                    document: {
                      title: readerIndexText(s.title, 500),
                      content: readerIndexText(s.content, 50000),
                      visibility: "private",
                      sourceCreatedAt: s.created_at,
                      sourceUpdatedAt: s.updated_at,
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
          const recipients = await rawReaderRows(
            sql`SELECT u.id,u.external_user_id,u.name,u.email,c.id AS chapter_id FROM chapter c JOIN edition e ON e.id=c.edition_id JOIN story s ON s.id=e.story_id JOIN reading_progress rp ON rp.story_id=s.id AND rp.in_library JOIN "user" u ON u.id=rp.user_id WHERE c.id=${job.resource_id}::uuid AND c.status='published' AND c.available_at<=clock_timestamp() AND NOT c.is_premium AND c.deleted_at IS NULL AND e.deleted_at IS NULL AND ${rawReaderPublicSql()} AND s.rating IN ('everyone','teen') AND u.status='active' AND u.sso_status='active' AND u.deleted_at IS NULL AND u.id>${cursor ?? "00000000-0000-0000-0000-000000000000"}::uuid ORDER BY u.id LIMIT 8`
          )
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
      await getDatabase().execute(
        sql`UPDATE reader_outbox SET stage=${stage},notification_cursor=${cursor ?? null}::uuid,status=${complete ? "delivered" : "pending"},attempts=0,completed_at=${complete ? new Date().toISOString() : null}::timestamptz,lease_token=NULL,lease_until=NULL,last_error=NULL,available_at=clock_timestamp() WHERE id=${job.id}::uuid AND lease_token=${lease}::uuid`
      )
      if (complete) delivered++
    } catch {
      await getDatabase().execute(
        sql`UPDATE reader_outbox SET status='failed',last_error='platform_unavailable',available_at=clock_timestamp()+${Math.min(3600, 2 ** Math.min(Number(job.attempts), 12))}*interval '1 second',lease_token=NULL,lease_until=NULL WHERE id=${job.id}::uuid AND lease_token=${lease}::uuid`
      )
      failed++
    }
  }
  return { claimed: jobs.length, delivered, failed }
}
