import { beforeEach, expect, it, vi } from "vitest"
const fixture = vi.hoisted(() => ({
  database: vi.fn(),
  credentials: vi.fn(),
  forward: vi.fn(),
}))
vi.mock("@/utils/environment", () => ({
  nodeEnv: "test",
  oauthCookiePrefix: "gorth",
  appUrl: "http://localhost:3032",
  authUrl: "http://localhost:3000",
  oauthClientId: "reader",
  oauthClientSecret: "fixture-confidential-secret",
  sessionSecret: "fixture-only-secret-at-least-32-bytes",
  isProduction: false,
  rateLimitEnabled: false,
  oauthReadScope: "reader:read",
  oauthWriteScope: "reader:write",
}))
vi.mock("@/database", () => ({ getDatabase: fixture.database }))
vi.mock("@/lib/auth/server", () => ({
  authServer: {
    handler: () => Response.json({ status: "native-better-auth" }),
  },
}))
vi.mock("@/models/session", () => ({
  rawReadAppIdentity: fixture.credentials,
  rawReadAppCredentials: fixture.credentials,
}))
vi.mock("@/services/route-forwarding", () => ({ rawForwardRouteRequest: fixture.forward }))
import { createApp } from "./http-app"
beforeEach(() => {
  vi.resetAllMocks()
  fixture.database.mockImplementation(() => {
    throw new Error("Unexpected DB access")
  })
  fixture.credentials.mockResolvedValue(null)
})
it("serves health/metadata in process without the retired Reader server", async () => {
  const app = createApp()
  expect(await (await app.request("/health")).json()).toEqual({ status: "ok" })
  expect(
    await (await app.request("/.well-known/oauth-protected-resource")).json()
  ).toMatchObject({
    resource: "http://localhost:3032",
    scopes_supported: ["reader:read", "reader:write"],
  })
  expect(fixture.database).not.toHaveBeenCalled()
  expect(fixture.forward).not.toHaveBeenCalled()
})
it("mounts Better Auth locally and denies private calls without a native session", async () => {
  const app = createApp()
  expect(await (await app.request("/auth/ok")).json()).toEqual({
    status: "native-better-auth",
  })
  for (const path of [
    "/user/me",
    "/resource/state",
    "/notification",
    "/discovery/search",
    "/reader/me/library",
    "/reader/me/progress/00000000-0000-4000-8000-000000000001",
    "/reader/me/preference",
    "/reader/studio/story",
    "/reader/studio/group",
  ])
    expect((await app.request(path)).status).toBe(401)
  expect(fixture.database).not.toHaveBeenCalled()
  expect(fixture.forward).not.toHaveBeenCalled()
})
it("rejects foreign-origin cookie mutations before forwarding", async () => {
  const response = await createApp().request(
    "http://localhost:3032/resource/state",
    {
      method: "POST",
      headers: {
        Origin: "https://evil.test",
        Cookie: "gorth.session_token=opaque",
      },
    }
  )
  expect(response.status).toBe(403)
  expect(fixture.forward).not.toHaveBeenCalled()
})
it("forwards the backend access token, strips upstream cookies and stops after logout", async () => {
  fixture.credentials.mockResolvedValue({
    credentials: { accessToken: "backend-access-token", audiences: ["http://localhost:5054"] },
  })
  fixture.forward.mockImplementation(async () =>
    Response.json(
      { ok: true },
      {
        headers: {
          "Set-Cookie": "foreign=value",
          Location: "https://evil.test",
        },
      }
    )
  )
  const app = createApp()
  const request = () =>
    app.request("http://localhost:3032/discovery/search?query=story", {
      headers: {
        Cookie: "gorth.session_token=opaque; gorth.access_token=untrusted",
        Authorization: "Bearer untrusted",
      },
    })
  const response = await request()
  expect(response.status).toBe(200)
  const options = fixture.forward.mock.calls[0][0]
  expect(options.url.origin).toBe("http://localhost:5054")
  expect(options.url.searchParams.get("application")).toBe("reader")
  expect(options.headers.get("authorization")).toBe(
    "Bearer backend-access-token"
  )
  expect(options.headers.get("cookie")).toBeNull()
  expect(response.headers.get("set-cookie")).toBeNull()
  expect(response.headers.get("location")).toBeNull()
  fixture.credentials.mockResolvedValue(null)
  expect((await request()).status).toBe(401)
  expect(fixture.forward).toHaveBeenCalledTimes(1)
})
it.each([
  ["notification", 5052],
  ["resource", 5053],
  ["discovery", 5054],
  ["payment", 5055],
  ["billing", 5056],
  ["media", 5057],
  ["insight", 5058],
])(
  "forwards %s directly to its managed service with the server-owned identity",
  async (domain, port) => {
    fixture.credentials.mockResolvedValue({
      credentials: { accessToken: "server-only-user-token", audiences: ["http://localhost:" + port] },
    })
    fixture.forward.mockResolvedValue(Response.json({ data: [] }))
    const response = await createApp().request(
      "http://localhost:3032/" + domain + "?application=task",
      {
        headers: {
          Cookie: "gorth.session_token=opaque",
          Authorization: "Bearer browser-forgery",
        },
      }
    )
    expect(response.status).toBe(200)
    const input = fixture.forward.mock.calls[0][0]
    expect(input.url.origin).toBe("http://localhost:" + port)
    expect(input.headers.get("authorization")).toBe(
      "Bearer server-only-user-token"
    )
    expect(input.headers.get("cookie")).toBeNull()
    expect(JSON.stringify(await response.json())).not.toContain(
      "server-only-user-token"
    )
    if (["resource", "discovery", "billing"].includes(String(domain)))
      expect(input.url.searchParams.get("application")).toBe("reader")
  }
)
vi.mock("@/services/platform-service", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/services/platform-service")>(),
  resolvePlatformResource: async (endpoint: string) => {
    const key = endpoint === "notification" ? "notify" : endpoint
    const services = ["notify", "resource", "discovery", "payment", "billing", "media", "insight", "commerce"]
    const index = services.indexOf(key)
    if (index < 0) return undefined
    return { key, origin: "http://localhost:" + (5052 + index) }
  },
}))
