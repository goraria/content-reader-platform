import "server-only"
import { sql } from "drizzle-orm"
import { rawReaderRows, rawCheckReaderEditor, type ReaderActor, type ReaderTransaction } from "@/models/index"
import { rawRequireEditionById } from "@/models/edition"
import { rawRequireChapterById } from "@/models/chapter"

export async function rawWriteReaderChapterSnapshot(
  tx: ReaderTransaction,
  id: string,
  actor: ReaderActor,
  pages: unknown[],
  text: string,
  version: number,
  contentType: string
) {
  await tx.execute(
    sql`INSERT INTO novel_chapter_revision(chapter_id,revision_number,status,format,text,structured_content,word_count,created_by_user_id) VALUES(${id}::uuid,${version},'draft','plain_text',${text},${JSON.stringify({ pages, contentType })}::jsonb,${text.trim() ? text.trim().split(/\s+/u).length : 0},${actor.id}::uuid)`
  )
}

export async function rawListReaderRevisions(
  actor: ReaderActor,
  id: string,
  page = 1
) {
  const c = await rawRequireChapterById(id),
    e = await rawRequireEditionById(String(c.edition_id))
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
      sql`SELECT id,revision_number AS version,status,change_summary AS summary,created_at AS "createdAt" FROM novel_chapter_revision WHERE chapter_id=${id}::uuid ORDER BY revision_number DESC LIMIT 50 OFFSET ${(page - 1) * 50}`
    ),
  }
}
