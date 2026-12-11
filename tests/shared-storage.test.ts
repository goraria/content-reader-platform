import { beforeEach, expect, it, vi } from "vitest"
import { PgDialect } from "drizzle-orm/pg-core"
import type { SQL } from "drizzle-orm"

const fixture = vi.hoisted(() => ({ execute: vi.fn(), quotaQuery: vi.fn() }))
vi.mock("@/database", async () => {
  const { drizzle } = await import("drizzle-orm/pg-proxy")
  const quotaDatabase = drizzle((...args) => fixture.quotaQuery(...args))
  return {
    getDatabase: () => Object.assign(quotaDatabase, {
      execute: fixture.execute,
      transaction: async (operation: (tx: { execute: typeof fixture.execute }) => unknown) =>
        await operation({ execute: fixture.execute }),
    }),
  }
})
import { databaseDpopReplayStore } from "@/lib/auth/dpop-replay-store"
import { createDatabaseRateLimitStore } from "@/models/rate-limit"

const dialect = new PgDialect()
beforeEach(() => {
  vi.restoreAllMocks()
  fixture.execute.mockReset()
  fixture.quotaQuery.mockReset()
})

it("keeps native DPoP dates and atomic duplicate handling in the SQL adapter", async () => {
  const queries: { sql: string; params: unknown[] }[] = []
  let insert = 0
  fixture.execute.mockImplementation(async (query: SQL) => {
    const compiled = dialect.sqlToQuery(query)
    queries.push(compiled)
    return compiled.sql.includes("INSERT") && ++insert === 1 ? [{ key: "proof-key" }] : []
  })
  const now = new Date(1000), expiresAt = new Date(2000)
  const input = { key: "proof-key", now, expiresAt }
  expect(await databaseDpopReplayStore.reserve(input)).toBe(true)
  expect(await databaseDpopReplayStore.reserve(input)).toBe(false)
  expect(queries[0]!.params).toEqual([now])
  expect(queries[1]!.params).toEqual([input.key, expiresAt])
  expect(queries[1]!.sql).toContain('ON CONFLICT ("key") DO NOTHING')
  fixture.execute.mockRejectedValueOnce(new Error("private-database-cause"))
  await expect(databaseDpopReplayStore.reserve(input)).rejects.toMatchObject({ code: "unavailable" })
})

it("keeps the persisted quota prefix, upsert and configured window while delegating Store mechanics", async () => {
  const now = 1_000_000
  vi.spyOn(Date, "now").mockReturnValue(now)
  const queries: { sql: string; params: unknown[] }[] = []
  fixture.quotaQuery.mockImplementation(async (sql: string, params: unknown[]) => {
    queries.push({ sql, params })
    return { rows: /insert|select/i.test(sql) ? [[2, String(now)]] : [] }
  })
  const store = createDatabaseRateLimitStore()
  store.init({ windowMs: 2000 })
  expect(await store.increment("reader")).toEqual({ totalHits: 2, resetTime: new Date(now + 2000) })
  expect(await store.get("reader")).toEqual({ totalHits: 2, resetTime: new Date(now + 2000) })
  await store.decrement("reader")
  await store.resetKey("reader")
  const insert = queries.find((query) => /insert/i.test(query.sql))!
  expect(insert.sql).toMatch(/on conflict\s*\("key"\) do update/i)
  expect(insert.params).toContain("hono:reader")
  expect(insert.params.map(Number)).toContain(now - 2000)
  expect(queries.some((query) => query.params.includes("hono:hono:reader"))).toBe(false)
  expect(queries[0]!.params).toContain("hono:%")
})
