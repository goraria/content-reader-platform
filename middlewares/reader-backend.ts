import "server-only"
import type { MiddlewareHandler } from "hono"
import type { Binding } from "@/modules/utils/interface"
import { rawVerifyReaderBackend } from "@/services/reader-platform"
export function requireReaderBackend(
  storage = false
): MiddlewareHandler<Binding> {
  return async (c, next) => {
    await rawVerifyReaderBackend(c.req.raw, storage)
    await next()
  }
}
