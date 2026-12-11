import { readFileSync } from "node:fs"
import { expect, it } from "vitest"
const read = (file: string) =>
  readFileSync(new URL("../" + file, import.meta.url), "utf8")
it("preserves Reader caller/fetcher and uses root Next/Hono", () => {
  expect(read("utils/fetcher.tsx")).toContain("formatApiPath(String(options.url))")
  expect(read("controllers/service-health.ts")).toContain("@gorth-com/structure/utils/requester")
  expect(read("app/(api)/internal/[[...route]]/route.ts")).toContain(
    "@hono/vercel"
  )
  expect(JSON.parse(read("package.json")).scripts.build).toBe("next build")
  expect(JSON.parse(read("package.json")).scripts.dev).toBe(
    "next dev --port 3032"
  )
  expect(JSON.parse(read("tsconfig.json")).exclude).toContain("pkg")
})
it("keeps central identity in SSO and native sessions/tokens in the app backend", () => {
  expect(read("lib/auth/server/index.ts")).toContain("encryptOAuthTokens: true")
  expect(read("lib/auth/server/index.ts")).toContain(
    "emailAndPassword: { enabled: false }"
  )
  expect(read("lib/auth/server/index.ts")).toContain('"/get-access-token"')
  const identityLookup = read("models/user.ts").split("export async function rawGetUserByExternalId")[1].split("export async function rawGetCurrentUser")[0]
  expect(identityLookup).not.toMatch(/\bor\(/)
  expect(identityLookup).toContain("eq(userTable.externalUserId, externalUserId)")
  expect(read("proxy.ts")).not.toContain("fetch(")
})
it("does not watch Next output or the archived apps through Tailwind", () => {
  expect(read("styles/globals.css")).not.toContain("../**/*.{ts,tsx}")
  expect(read("styles/globals.css")).toContain(
    '@import "@gorth-com/primitive/globals.css"'
  )
})
