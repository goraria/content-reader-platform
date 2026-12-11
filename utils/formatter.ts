import { getCorsHeaders as getCorsHeadersForOrigin } from "@gorth-com/structure/utils/formatter"
import { resolveRedirect as resolveRedirectForOrigin } from "@gorth-com/structure/utils/formatter"
import { formatApiPath as formatApiPathForDomains } from "@gorth-com/structure/utils/formatter"
import { normalizeOrigin } from "@gorth-com/structure/utils/formatter";
import type { ApiErrorPayload, CallerMethod, CallerToastConfig, EndpointFetchArgs } from "@/modules/utils/interface"

import { appUrl } from "@/utils/environment"
import type { AuthUser, SsoExchangeResponse } from "@/modules/utils/interface"


export function getSsoUser(payload: unknown): AuthUser | null {
  const data = payload as SsoExchangeResponse

  if (
    !data.user ||
    typeof data.user.id !== "string" ||
    typeof data.user.email !== "string"
  ) {
    return null
  }

  return {
    id: data.user.id,
    email: data.user.email,
    name: typeof data.user.name === "string" ? data.user.name : data.user.email,
    username:
      typeof data.user.username === "string" ? data.user.username : null,
    image: typeof data.user.image === "string" ? data.user.image : null,
  }
}

const clientOrigin = normalizeOrigin(appUrl)

export function resolveRedirect(value: string | null) {
  return resolveRedirectForOrigin(value, clientOrigin)
}

export function getCorsHeaders(request: Request): HeadersInit {
  return getCorsHeadersForOrigin(request, clientOrigin)
}

export function buildAppExchangeCodeUrl(redirect: string, code: string) {
  const target = new URL(redirect)
  const state = target.searchParams.get("auth_state")

  target.searchParams.delete("auth_state")

  const next = `${target.pathname}${target.search}${target.hash}` || "/"

  target.pathname = "/auth/exchange"
  target.search = ""
  target.hash = ""
  target.searchParams.set("code", code)
  target.searchParams.set("next", next)

  if (state) {
    target.searchParams.set("state", state)
  }

  return target.toString()
}

const internalApiDomains = new Set(["reader", "user", "demo", "health"])

const externalApiDomains = new Set([
  "billing",
  "discovery",
  "insight",
  "media",
  "notification",
  "payment",
  "resource",
])

// Canonicalize dynamic same-origin query and mutation paths.
export function formatApiPath(path: string) {
  return formatApiPathForDomains(path, internalApiDomains, externalApiDomains)
}
