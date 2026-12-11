import { it, expect, afterAll } from "vitest"
import { sql } from "drizzle-orm"
import { getDatabase } from "@/database"
import { fixtureReaderRows as rawReaderRows } from "./sql-fixture"
const id = (kind: number, n: number) =>
  `5eedde10-0000-4000-8000-${String(kind * 1000 + n).padStart(12, "0")}`
it.each([
  ["user", 1],
  ["publisher", 2],
  ["contributor", 3],
  ["contributor", 4],
  ["genre", 5],
  ["tag", 6],
  ["content_source", 7],
  ["story", 10],
  ["story", 11],
  ["edition", 12],
  ["edition", 13],
  ["volume", 14],
  ["volume", 15],
  ["chapter", 16],
  ["chapter", 17],
  ["chapter_content", 18],
  ["novel_manuscript", 19],
  ["novel_character", 20],
  ["novel_glossary_entry", 21],
  ["source_mapping", 22],
  ["reading_progress", 23],
  ["reader_preference", 24],
  ["reader_editor", 25],
  ["reader_group_member", 26],
  ["novel_chapter_revision", 27],
  ["reader_outbox", 28],
  ["reader_outbox", 29],
  ["reading_session", 31],
] as const)(
  "has 40 persisted namespace records in %s kind %i",
  async (table, kind) => {
    const [r] = await rawReaderRows(
      sql`SELECT count(*)::int n FROM ${sql.identifier(table)} WHERE id IN (${sql.join(
        Array.from({ length: 40 }, (_, n) => sql`${id(kind, n + 1)}::uuid`),
        sql`,`
      )})`
    )
    expect(r.n).toBe(40)
  }
)
it("keeps manga drafts unpublished until actual Media page assets exist", async () => {
  const [r] = await rawReaderRows(
    sql`SELECT count(*)::int n FROM chapter WHERE id IN (${sql.join(
      Array.from({ length: 40 }, (_, n) => sql`${id(17, n + 1)}::uuid`),
      sql`,`
    )}) AND status='draft' AND page_count=0`
  )
  expect(r.n).toBe(40)
})
afterAll(async () => {
  await getDatabase().$client.end()
})
