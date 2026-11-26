import "server-only"
import { sql } from "drizzle-orm"
import { rawReaderPlatformRequest } from "@/services/reader-platform"
import { rawReaderRows, rawReaderError, type ReaderActor } from "@/models/index"
import { rawCheckReaderChapterAccess } from "@/models/chapter"
import { rawGetReaderStory } from "@/models/story"
import type { z } from "@gorth-com/structure/cores/zod"
import { uploadInput } from "@/schemas/reader"
import * as env from "@/utils/environment"
export async function rawInspectReaderAssets(
  ids: string[],
  owner?: string
) {
  if (!ids.length) return []
  if (new Set(ids).size !== ids.length)
    rawReaderError(400, "duplicate_page_asset")
  const result = await rawReaderPlatformRequest<{
    data: { id: string; contentType: string; size: number }[]
  }>("media", "/media/reader/inspect", "POST", {
    assetIds: ids,
    ...(owner ? { ownerExternalUserId: owner } : {}),
  })
  if (
    !Array.isArray(result.data) ||
    result.data.length !== ids.length ||
    ids.some(
      (id) =>
        !result.data.some(
          (a) =>
            a.id === id &&
            ["image/png", "image/jpeg", "image/webp"].includes(a.contentType) &&
            a.size > 0 &&
            a.size <= 20 * 1024 * 1024
        )
    )
  )
    rawReaderError(400, "invalid_reader_asset")
  return result.data
}
export async function rawCreateReaderUpload(
  input: z.infer<typeof uploadInput>,
  token: string
) {
  return rawReaderPlatformRequest(
    "media",
    "/media/upload",
    "POST",
    {
      ...input,
      type: "image",
      visibility: "private",
      resourceType: "reader-content",
      metadata: {},
      multipart: false,
    },
    token
  )
}
export async function rawCompleteReaderUpload(
  id: string,
  token: string,
  abort = false
) {
  const row = await rawReaderPlatformRequest<{
    asset: { application: string; resourceType: string }
  }>("media", "/media/upload/" + id, "GET", undefined, token)
  if (
    row.asset.application !== "reader" ||
    row.asset.resourceType !== "reader-content"
  )
    rawReaderError(403, "invalid_upload_binding")
  return rawReaderPlatformRequest(
    "media",
    "/media/upload/" + id + (abort ? "" : "/complete"),
    abort ? "DELETE" : "POST",
    {},
    token
  )
}
export async function rawReaderPageUrl(
  actor: ReaderActor | null,
  id: string,
  preview = false
) {
  const [page] = await rawReaderRows(
    sql`SELECT chapter_id,media_asset_id FROM chapter_page WHERE id=${id}::uuid AND media_asset_id IS NOT NULL`
  )
  if (!page) rawReaderError(404, "page_not_found")
  await rawCheckReaderChapterAccess(actor, String(page.chapter_id), preview)
  return rawReaderPlatformRequest<{ url: string; expiresIn: number }>(
    "media",
    "/media/reader/asset-url",
    "POST",
    { assetId: page.media_asset_id }
  )
}
export async function rawReaderCoverUrl(
  actor: ReaderActor | null,
  id: string
) {
  await rawGetReaderStory(actor, id)
  const [s] = await rawReaderRows(
    sql`SELECT cover_asset_id FROM story WHERE id=${id}::uuid`
  )
  if (!s?.cover_asset_id) rawReaderError(404, "cover_not_found")
  return rawReaderPlatformRequest<{ url: string; expiresIn: number }>(
    "media",
    "/media/reader/asset-url",
    "POST",
    { assetId: s.cover_asset_id }
  )
}
export function rawReaderStorageCredential(bucketName: string) {
  if (
    !env.awsEndpointUrlS3 ||
    !env.awsBucket ||
    !env.awsRegion ||
    !env.awsAccessKeyId ||
    !env.awsSecretAccessKey
  )
    rawReaderError(503, "storage_not_configured")
  const endpoint = new URL(env.awsEndpointUrlS3)
  if (
    endpoint.protocol !== "https:" ||
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash ||
    endpoint.pathname !== "/" ||
    bucketName !== env.awsBucket
  )
    rawReaderError(403, "storage_profile_mismatch")
  return {
    endpoint: env.awsEndpointUrlS3,
    region: env.awsRegion,
    bucketName: env.awsBucket,
    accessKeyId: env.awsAccessKeyId,
    secretAccessKey: env.awsSecretAccessKey,
  }
}
