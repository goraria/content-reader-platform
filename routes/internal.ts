import "server-only"
import { Hono } from "hono"


import { actReaderStorageCredential } from "@/controllers/reader"

import { requireReaderBackend } from "@/middlewares/reader-backend"

export const internalRoutes = new Hono()
internalRoutes.post(
  "/storage/credential",
  requireReaderBackend(true),
  actReaderStorageCredential
)
