import { beforeEach, expect, it, vi } from "vitest"
const f = vi.hoisted(() => ({ http: vi.fn(), grant: vi.fn() }))
vi.mock("@/utils/environment", () => ({
  isProduction: true,
  appUrl: "https://reader.test",
  authUrl: "https://sso.test",
  oauthClientId: "existing-reader",
  oauthClientSecret: "fixture-only",
}))
vi.mock("@gorth-com/structure/utils/requester", () => ({ requester: f.http }))
vi.mock("better-auth/oauth2", () => ({
  clientCredentialsTokenRequest: f.grant,
  requestToResourceInput: vi.fn(),
  verifyAccessTokenRequest: vi.fn(),
  isInsufficientScopeError: () => false,
}))
beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  f.grant.mockResolvedValue({
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams("grant_type=client_credentials"),
  })
  f.http.mockImplementation(async (input) => ({
    status: 200,
    data:
      input.url === "https://sso.test/auth/oauth2/token"
        ? {
            access_token: "machine-only",
            token_type: "Bearer",
            expires_in: 120,
          }
        : { ok: true },
  }))
})
it("coalesces native client-credentials requests using the existing confidential identity", async () => {
  const { rawReaderBackendToken: readerBackendToken } = await import("@/services/reader-platform")
  expect(
    await Promise.all([
      readerBackendToken("media"),
      readerBackendToken("media"),
    ])
  ).toEqual(["machine-only", "machine-only"])
  expect(f.grant).toHaveBeenCalledTimes(1)
  expect(f.grant.mock.calls[0][0]).toMatchObject({
    options: { clientId: "existing-reader" },
    scope: "reader:media:delegate",
    resource: "https://media.test",
  })
  expect(JSON.stringify(f.grant.mock.calls)).not.toContain("worker-client")
})
it("pins each request to the managed registry and forbids URL/path escape", async () => {
  const { rawTrustedReaderOrigin: trustedReaderOrigin, rawReaderPlatformRequest: readerPlatformRequest } =
    await import("@/services/reader-platform")
  for (const u of [
    "http://public.test",
    "https://user:pass@reader.test",
    "https://reader.test/x",
    "https://reader.test?x=1",
  ])
    expect(() => trustedReaderOrigin(u)).toThrow()
  for (const path of [
    "/media/../auth/token",
    "https://evil.test/media/asset",
    "/media/asset?key=secret",
  ])
    await expect(
      readerPlatformRequest("media", path, "GET")
    ).rejects.toMatchObject({ status: 400 })
  await readerPlatformRequest("media", "/media/reader/inspect", "POST", {
    assetIds: [],
  })
  expect(f.http.mock.calls.at(-1)?.[0]).toMatchObject({
    url: new URL("https://media.test/media/reader/inspect"),
    redirect: "error",
    cache: "no-store",
    headers: { Authorization: "Bearer machine-only" },
  })
})
it("requires delegated user access for Resource rather than impersonating a user", async () => {
  const { rawReaderPlatformRequest: readerPlatformRequest } = await import("@/services/reader-platform")
  await expect(
    readerPlatformRequest("resource", "/resource/comment", "POST", {})
  ).rejects.toMatchObject({ status: 403 })
  await readerPlatformRequest(
    "resource",
    "/resource/comment",
    "POST",
    {},
    "verified-user"
  )
  expect(f.grant).not.toHaveBeenCalled()
  expect(f.http.mock.calls[0][0].headers.Authorization).toBe(
    "Bearer verified-user"
  )
})
it("invalidates rejected grants and propagates provider outages without returning credentials", async () => {
  const { rawReaderPlatformRequest: readerPlatformRequest } = await import("@/services/reader-platform")
  f.http.mockImplementation(async (input) => ({
    status: input.url === "https://sso.test/auth/oauth2/token" ? 200 : 401,
    data: {
      access_token: "machine-only",
      token_type: "Bearer",
      expires_in: 120,
    },
  }))
  await expect(
    readerPlatformRequest("media", "/media/asset", "GET")
  ).rejects.toMatchObject({ status: 401 })
  await expect(
    readerPlatformRequest("media", "/media/asset", "GET")
  ).rejects.toMatchObject({ status: 401 })
  expect(f.grant).toHaveBeenCalledTimes(2)
  f.http.mockResolvedValue({ status: 503, data: {} })
  await expect(
    readerPlatformRequest("media", "/media/asset", "GET")
  ).rejects.toBeTruthy()
})

vi.mock("@/services/platform-service", () => ({
  resolvePlatformOrigin: async (endpoint: string) => ({
    notification: "https://notify.test",
    resource: "https://resource.test",
    media: "https://media.test",
    discovery: "https://discovery.test",
    insight: "https://insight.test",
  } as Record<string, string>)[endpoint],
}));
