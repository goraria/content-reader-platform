import { readFileSync } from "node:fs"
import { beforeEach, expect, it, vi } from "vitest"
import { Hono } from "hono"
const f = vi.hoisted(() => ({
  request: vi.fn(),
  story: vi.fn(),
  chapter: vi.fn(),
}))
vi.mock("@/utils/reader-controller", () => ({
  readerActor: async () => ({
    id: "verified-local",
    subject: "verified-sso",
    isAdmin: false,
  }),
  readerJson: (c: import("hono").Context) => c.req.json(),
}))
vi.mock("@/services/reader-platform", () => ({
  rawReaderPlatformRequest: f.request,
}))
vi.mock("@/models/story", () => ({
  rawGetReaderStory: f.story,
}))
vi.mock("@/models/chapter", () => ({
  rawGetReaderChapter: f.chapter,
}))
import { actReportReaderContent } from "@/controllers/reader"
import { reportSchema } from "../../insight-governance/schemas/insight"
const app = new Hono().post("/report", actReportReaderContent)
app.onError((_, c) => c.json({ error: "denied" }, 403))
beforeEach(() => {
  vi.clearAllMocks()
  f.story.mockResolvedValue({})
  f.chapter.mockResolvedValue({})
  f.request.mockResolvedValue({ id: crypto.randomUUID() })
})
it.each(["story", "chapter"])(
  "reports a published %s using the real Insight route, schema and delegated identity",
  async (resourceType) => {
    const resourceId = crypto.randomUUID(),
      reason = "Original rights evidence " + "x".repeat(300)
    const response = await app.request("/report", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Authorization: "Bearer verified-user",
      },
      body: JSON.stringify({ resourceType, resourceId, reason }),
    })
    expect(response.status).toBe(201)
    const [domain, path, method, body, token] = f.request.mock.calls[0]
    const contract = JSON.parse(
      readFileSync(
        new URL(
          "../../insight-governance/tests/fixtures/route-contract.json",
          import.meta.url
        ),
        "utf8"
      )
    ) as string[]
    expect(contract).toContain(method + " " + path)
    expect(domain).toBe("insight")
    expect(token).toBe("verified-user")
    expect(reportSchema.safeParse(body).success).toBe(true)
    expect(body).toMatchObject({
      resourceType,
      resourceId,
      reason: "copyright_or_safety",
      details: reason,
    })
  }
)
it("does not send moderation reports for inaccessible chapter IDs", async () => {
  f.chapter.mockRejectedValue(new Error("private chapter"))
  const response = await app.request("/report", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Authorization: "Bearer verified-user",
    },
    body: JSON.stringify({
      resourceType: "chapter",
      resourceId: crypto.randomUUID(),
      reason: "Access denied fixture",
    }),
  })
  expect(response.status).toBe(403)
  expect(f.request).not.toHaveBeenCalled()
})
