import { beforeEach, expect, it, vi } from "vitest"
import { Hono } from "hono"
const f = vi.hoisted(() => ({ user: vi.fn() }))
vi.mock("@/models/user", () => ({ rawGetUserByExternalId: f.user }))
import { readerActor, readerJson } from "@/utils/reader-controller"
import { ReaderError } from "@/models/index"
const app = new Hono()
app.onError((e, c) =>
  e instanceof ReaderError
    ? c.json({ error: e.code }, e.status as 400)
    : c.json({ error: "internal" }, 500)
)
app.get("/actor", async (c: Parameters<typeof readerActor>[0]) => {
  c.set("auth", {
    user: { id: "verified-sso-subject" },
    app: { role: "admin", roles: ["admin"] },
  } as never)
  return c.json(await readerActor(c))
})
app.post("/input", async (c: Parameters<typeof readerJson>[0]) =>
  c.json((await readerJson(c)) as object)
)
beforeEach(() => {
  vi.clearAllMocks()
  f.user.mockResolvedValue({
    id: "local-reader-user",
    externalUserId: "verified-sso-subject",
    status: "active",
    role: "user",
    deletedAt: null,
  })
})
it("uses the verified local role instead of elevating from application claims", async () => {
  const response = await app.request("/actor")
  expect(await response.json()).toEqual({
    id: "local-reader-user",
    subject: "verified-sso-subject",
    isAdmin: false,
  })
  expect(f.user).toHaveBeenCalledWith("verified-sso-subject")
})
it("requires an active local account and prevents stale deleted identities", async () => {
  for (const user of [
    null,
    { status: "suspended" },
    { status: "active", deletedAt: new Date() },
  ]) {
    f.user.mockResolvedValueOnce(user)
    expect((await app.request("/actor")).status).toBe(403)
  }
})
it("returns controlled 400/415 responses for malformed JSON and false JSON media types", async () => {
  expect(
    (
      await app.request("/input", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{invalid",
      })
    ).status
  ).toBe(400)
  expect(
    (
      await app.request("/input", {
        method: "POST",
        headers: { "content-type": "application/json-evil" },
        body: "{}",
      })
    ).status
  ).toBe(415)
  expect(
    await (
      await app.request("/input", {
        method: "POST",
        headers: { "content-type": "application/json; charset=utf-8" },
        body: '{"safe":true}',
      })
    ).json()
  ).toEqual({ safe: true })
})
