import { readFile } from "node:fs/promises"
import nextEnv from "@next/env"
import postgres from "@gorth-com/structure/cores/postgres"

nextEnv.loadEnvConfig(process.cwd())
const { databaseUrl } = await import("../utils/environment.ts")
if (!databaseUrl) throw new Error("DATABASE_URL is required")
const database = postgres(databaseUrl, { max: 1, prepare: false })
async function domainSnapshot(transaction) {
    return transaction`SELECT
    (SELECT count(*) FROM public."publisher") AS "publisher",
    (SELECT count(*) FROM public."contributor") AS "contributor",
    (SELECT count(*) FROM public."genre") AS "genre",
    (SELECT count(*) FROM public."tag") AS "tag",
    (SELECT count(*) FROM public."story") AS "story",
    (SELECT count(*) FROM public."story_localization") AS "story_localization",
    (SELECT count(*) FROM public."story_contributor") AS "story_contributor",
    (SELECT count(*) FROM public."story_genre") AS "story_genre",
    (SELECT count(*) FROM public."story_tag") AS "story_tag",
    (SELECT count(*) FROM public."edition") AS "edition",
    (SELECT count(*) FROM public."volume") AS "volume",
    (SELECT count(*) FROM public."chapter") AS "chapter",
    (SELECT count(*) FROM public."chapter_content") AS "chapter_content",
    (SELECT count(*) FROM public."chapter_page") AS "chapter_page",
    (SELECT count(*) FROM public."novel_manuscript") AS "novel_manuscript",
    (SELECT count(*) FROM public."novel_chapter_revision") AS "novel_chapter_revision",
    (SELECT count(*) FROM public."novel_glossary_entry") AS "novel_glossary_entry",
    (SELECT count(*) FROM public."novel_character") AS "novel_character",
    (SELECT count(*) FROM public."story_relation") AS "story_relation",
    (SELECT count(*) FROM public."content_source") AS "content_source",
    (SELECT count(*) FROM public."source_mapping") AS "source_mapping",
    (SELECT count(*) FROM public."reading_progress") AS "reading_progress",
    (SELECT count(*) FROM public."reading_session") AS "reading_session",
    (SELECT count(*) FROM public."reader_preference") AS "reader_preference",
    (SELECT count(*) FROM public."rate_limit") AS "rate_limit"`
}

try {
    const migration = await readFile(
        new URL("../database/migrations/20261011-better-auth.sql", import.meta.url),
        "utf8"
    )
    const result = await database.begin(async (transaction) => {
        await transaction`SELECT pg_advisory_xact_lock(hashtextextended('gorth:better-auth-migration', 0))`
        const before = await transaction`SELECT id FROM public."user" ORDER BY id`
        const domainBefore = await domainSnapshot(transaction)
        await transaction.unsafe(migration)
        const after = await transaction`SELECT id FROM public."user" ORDER BY id`
        if (JSON.stringify(before) !== JSON.stringify(after))
            throw new Error("User identities changed; rollback")
        const missing =
            await transaction`SELECT count(*)::int AS count FROM public."user" u
      WHERE NOT EXISTS (SELECT 1 FROM public.account a WHERE a.user_id = u.id AND a.provider_id = 'gorth' AND a.account_id = u.external_user_id)`
        if (missing[0].count !== 0)
            throw new Error("Account bindings are incomplete; rollback")
        const domainAfter = await domainSnapshot(transaction)
        if (JSON.stringify(domainBefore) !== JSON.stringify(domainAfter))
            throw new Error("Reader data changed; rollback")
        return {
            usersPreserved: after.length,
            accountBindingsVerified: true,
            readerDataPreserved: true,
        }
    })
    console.log(JSON.stringify(result))
} catch {
    console.error(
        "Migration failed; transaction rolled back. No credentials logged."
    )
    process.exitCode = 1
} finally {
    await database.end()
}
