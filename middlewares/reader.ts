import "server-only"
import type { MiddlewareHandler } from "hono"
import { getSessionCookie } from "better-auth/cookies"
import { requireAuth } from "@/middlewares/auth"
import { oauthCookiePrefix } from "@/utils/environment"
import type { Binding } from "@/modules/utils/interface"
export function readerOptionalAuth(): MiddlewareHandler<Binding> {
  return async (c, next) => {
    if (
      c.req.header("authorization") ||
      getSessionCookie(c.req.raw, { cookiePrefix: oauthCookiePrefix })
    )
      return requireAuth()(c, next)
    return next()
  }
}
