"use client"
import { readerMutation } from "@/queries/reader"
export function createReaderAppeal(id: string, reason: string) {
  return readerMutation("/external/insight/enforcement/" + id + "/appeal", { reason })
}
export function reviewReaderReport(
  id: string,
  status: "reviewing" | "resolved" | "dismissed",
  decision: string
) {
  return readerMutation(
    "/external/insight/moderation/report/" + id,
    { status, decision },
    "PATCH"
  )
}
export function decideReaderAppeal(
  id: string,
  accepted: boolean,
  resolution: string
) {
  return readerMutation(
    "/external/insight/appeal/" + id,
    { accepted, resolution },
    "PATCH"
  )
}
export function enforceReaderContent(
  resourceType: string,
  resourceId: string,
  reason: string
) {
  return readerMutation("/external/insight/enforcement", {
    resourceType,
    resourceId,
    type: "content_removal",
    reason,
  })
}
export function moderateReaderComment(
  id: string,
  hidden: boolean,
  reason: string
) {
  return readerMutation(
    "/external/resource/reader/comment/" + id + "/moderation",
    { hidden, reason },
    "PATCH"
  )
}
export function resolveReaderCommentReport(id: string, resolution: string) {
  return readerMutation(
    "/external/resource/report/" + id,
    { status: "resolved", resolution },
    "PATCH"
  )
}
