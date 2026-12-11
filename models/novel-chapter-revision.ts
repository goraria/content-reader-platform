import "server-only"
import { desc, eq } from "drizzle-orm"
import { getDatabase } from "@/database"
import { novelChapterRevisionsTable as table } from "@/database/schema"
import { formatReaderValue } from "@/utils/reader-formatter"
import { rawCheckReaderEditor, type ReaderActor, type ReaderTransaction } from "@/models/index"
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
  await tx.insert(table).values({ chapterId: id, revisionNumber: version, status: "draft",
    format: "plain_text", text, structuredContent: { pages, contentType },
    wordCount: text.trim() ? text.trim().split(/\s+/u).length : 0, createdByUserId: actor.id,
  })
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
    data: formatReaderValue(await getDatabase().select({ id: table.id, version: table.revisionNumber,
      status: table.status, summary: table.changeSummary, createdAt: table.createdAt,
    }).from(table).where(eq(table.chapterId, id)).orderBy(desc(table.revisionNumber))
      .limit(50).offset((page - 1) * 50)),
  }
}
