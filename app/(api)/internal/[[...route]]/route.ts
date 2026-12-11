import { handle } from "@hono/vercel"
import { Hono } from "hono"
import { externalOriginRoutes } from "@/routes/external-origin";
import { platformServiceRoutes } from "@/routes/platform-service";
import { http, httpError, httpNotFound, httpMethods } from "@/middlewares/http"
import { userRoutes } from "@/routes/user"
import { readerRoutes } from "@/routes/reader"
import { sharedRoutes } from "@/routes/shared"
const router = new Hono()
router.use(http)
router.onError(httpError)
router.notFound(httpNotFound)
router.use(httpMethods(router))
router.route("/internal/user", userRoutes)
router.route("/internal/reader", readerRoutes)
router.route("/internal", sharedRoutes)
export const runtime = "nodejs"
// The dashboard uses the same internal API across consumer applications.
router.route("/internal/admin/external-origin", externalOriginRoutes);
router.route("/internal/admin/platform-service", platformServiceRoutes);
export const dynamic = "force-dynamic"
export const GET = handle(router)
export const HEAD = handle(router)
export const POST = handle(router)
export const PUT = handle(router)
export const PATCH = handle(router)
export const DELETE = handle(router)
export const OPTIONS = handle(router)
