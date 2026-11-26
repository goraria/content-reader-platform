import { readFileSync } from "node:fs"
import { beforeEach, expect, it, vi } from "vitest"
const f = vi.hoisted(() => ({ mutate: vi.fn() }))
vi.mock("@/queries/reader", () => ({ readerMutation: f.mutate }))
import {
  createReaderAppeal,
  reviewReaderReport,
  decideReaderAppeal,
  enforceReaderContent,
  moderateReaderComment,
  resolveReaderCommentReport,
} from "@/queries/reader-safety"
const contracts = {
  insight: JSON.parse(
    readFileSync(
      new URL(
        "../../insight-governance/tests/fixtures/route-contract.json",
        import.meta.url
      ),
      "utf8"
    )
  ) as string[],
  resource: JSON.parse(
    readFileSync(
      new URL(
        "../../resource-interaction/tests/fixtures/route-contract.json",
        import.meta.url
      ),
      "utf8"
    )
  ) as string[],
}
beforeEach(() => {
  vi.clearAllMocks()
  f.mutate.mockResolvedValue({})
})
function check() {
  const [path, , method = "POST"] = f.mutate.mock.calls[0]
  expect(path).toMatch(/^\/external\//)
  const upstream = String(path).slice("/external".length)
  const domain = upstream.split("/")[1] as keyof typeof contracts
  const matches = contracts[domain].some((route) => {
    const [verb, ...rest] = route.split(" ")
    return (
      verb === method &&
      new RegExp("^" + rest.join(" ").replace(/:[^/]+/g, "[^/]+") + "$").test(
        upstream
      )
    )
  })
  expect(matches, "service route does not exist: " + method + " " + path).toBe(
    true
  )
}
it("reviews reports with the actual Insight PATCH contract", async () => {
  await reviewReaderReport(
    crypto.randomUUID(),
    "resolved",
    "Reviewed license evidence"
  )
  check()
  expect(f.mutate.mock.calls[0][1]).toEqual({
    status: "resolved",
    decision: "Reviewed license evidence",
  })
})
it("decides appeals with the actual Insight PATCH contract", async () => {
  await decideReaderAppeal(
    crypto.randomUUID(),
    true,
    "Original rights established"
  )
  check()
  expect(f.mutate.mock.calls[0][1]).toMatchObject({ accepted: true })
})
it("creates owner appeals and takedowns through the native Insight routes", async () => {
  await createReaderAppeal(crypto.randomUUID(), "Original work")
  check()
  f.mutate.mockClear()
  await enforceReaderContent("chapter", crypto.randomUUID(), "Rights verified")
  check()
})
it("moderates comments and resolves reports through Resource without local duplicate tables", async () => {
  await moderateReaderComment(crypto.randomUUID(), true, "Abuse review")
  check()
  f.mutate.mockClear()
  await resolveReaderCommentReport(crypto.randomUUID(), "Hidden by moderator")
  check()
})
