import "server-only"
import type { MiddlewareHandler } from "hono"
import { getSessionCookie } from "better-auth/cookies"
import { requireAuth } from "@/middlewares/auth"
import { oauthCookiePrefix } from "@/utils/environment"
import type { ApiEnv } from "@/utils/interface"
export function readerOptionalAuth(): MiddlewareHandler<ApiEnv> {
  return async (c, next) => {
    if (
      c.req.header("authorization") ||
      getSessionCookie(c.req.raw, { cookiePrefix: oauthCookiePrefix })
    )
      return requireAuth()(c, next)
    return next()
  }
}
