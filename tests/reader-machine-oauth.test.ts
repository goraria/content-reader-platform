import { beforeAll, beforeEach, expect, it, vi } from "vitest"
import {
  generateKeyPair,
  exportJWK,
  SignJWT,
} from "@gorth-com/structure/cores/jose"
vi.mock("@/utils/environment", () => ({
  appUrl: "https://reader-machine.test",
  authUrl: "https://sso-machine.test",
  isProduction: true,
}))
import { rawVerifyReaderBackend } from "@/services/reader-platform"
let pair: Awaited<ReturnType<typeof generateKeyPair>>,
  key: Awaited<ReturnType<typeof exportJWK>>
beforeAll(async () => {
  pair = await generateKeyPair("ES256")
  key = {
    ...(await exportJWK(pair.publicKey)),
    kid: "reader-machine-key",
    alg: "ES256",
  }
})
beforeEach(() => {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = input instanceof Request ? input.url : String(input)
    if (url !== "https://sso-machine.test/auth/jwks")
      throw new Error("Unexpected network")
    return Response.json({ keys: [key] })
  })
})
async function token(override: Record<string, unknown> = {}, typ = "at+jwt") {
  const now = Math.floor(Date.now() / 1000)
  return new SignJWT({
    iss: "https://sso-machine.test/auth",
    aud: "https://reader-machine.test",
    sub: "existing-confidential",
    azp: "existing-confidential",
    client_id: "existing-confidential",
    iat: now,
    exp: now + 120,
    scope: "reader:dispatch",
    ...override,
  })
    .setProtectedHeader({ alg: "ES256", kid: "reader-machine-key", typ })
    .sign(pair.privateKey)
}
function request(
  bearer?: string,
  headers: Record<string, string | undefined> = {}
) {
  const wire = new Headers()
  for (const [name, value] of Object.entries(headers))
    if (value !== undefined) wire.set(name, value)
  if (bearer) wire.set("Authorization", "Bearer " + bearer)
  return new Request("https://reader-machine.test/reader/event/dispatch", {
    headers: wire,
  })
}
it("verifies a real signed machine JWT through the native Better Auth verifier", async () => {
  await expect(
    rawVerifyReaderBackend(request(await token()))
  ).resolves.toBeUndefined()
})
it.each([
  { scope: "reader:read" },
  { sub: "user", sid: "session" },
  // Better Auth normalizes client_id from azp after signature verification.
  { azp: "different" },
  { azp: undefined },
  { client_id: undefined },
  { iss: "https://foreign.test/auth" },
  { aud: "https://foreign.test" },
  { exp: 1 },
  { iat: 9999999999, exp: 99999999999 },
  { cnf: { jkt: "bound-proof" } },
  { status: "inactive" },
])("rejects invalid or user grants %j", async (override) => {
  await expect(
    rawVerifyReaderBackend(request(await token(override)))
  ).rejects.toBeTruthy()
})
it("rejects missing, ID, overlong and tampered tokens", async () => {
  await expect(rawVerifyReaderBackend(request())).rejects.toBeTruthy()
  await expect(
    rawVerifyReaderBackend(request(await token({}, "JWT")))
  ).rejects.toBeTruthy()
  const now = Math.floor(Date.now() / 1000)
  await expect(
    rawVerifyReaderBackend(request(await token({ exp: now + 3600 })))
  ).rejects.toBeTruthy()
  const parts = (await token()).split(".")
  parts[2] = "A".repeat(parts[2]!.length)
  await expect(
    rawVerifyReaderBackend(request(parts.join(".")))
  ).rejects.toBeTruthy()
})
it.each([
  { Cookie: "session=normal" },
  { Origin: "https://reader-machine.test" },
  { "Sec-Fetch-Site": "same-origin" },
])("rejects browser headers even with valid tokens %j", async (headers) => {
  await expect(
    rawVerifyReaderBackend(request(await token(), headers))
  ).rejects.toMatchObject({ status: 403 })
})
it("requires the storage URL audience and a 120-second lifetime", async () => {
  const storage = {
    aud: "https://reader-machine.test/internal/storage/credential",
    scope: "storage:reader:credential",
  }
  await expect(
    rawVerifyReaderBackend(request(await token(storage)), true)
  ).resolves.toBeUndefined()
  await expect(
    rawVerifyReaderBackend(request(await token()), true)
  ).rejects.toBeTruthy()
  await expect(
    rawVerifyReaderBackend(
      request(
        await token({ ...storage, exp: Math.floor(Date.now() / 1000) + 300 })
      ),
      true
    )
  ).rejects.toBeTruthy()
})

vi.mock("@/services/platform-service", () => ({
  resolvePlatformOrigin: async (endpoint: string) => ({
    notification: "https://notify-machine.test",
    resource: "https://resource-machine.test",
    discovery: "https://discovery-machine.test",
    media: "https://media-machine.test",
    insight: "https://insight-machine.test",
  } as Record<string, string>)[endpoint],
}));
