import "server-only"
import type { MiddlewareHandler } from "hono"
import type { ApiEnv } from "@/utils/interface"
import { rawVerifyReaderBackend } from "@/services/reader-platform"
export function requireReaderBackend(
  storage = false
): MiddlewareHandler<ApiEnv> {
  return async (c, next) => {
    await rawVerifyReaderBackend(c.req.raw, storage)
    await next()
  }
}
