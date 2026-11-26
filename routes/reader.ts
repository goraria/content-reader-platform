import { Hono } from "hono"
import { requireAuth } from "@/middlewares/auth"
import { readerOptionalAuth } from "@/middlewares/reader"
import { requireReaderBackend } from "@/middlewares/reader-backend"
import * as controller from "@/controllers/reader"
export const readerRoutes = new Hono()
readerRoutes.get(
  "/contributor/:id",
  readerOptionalAuth(),
  controller.actGetReaderContributor
)
readerRoutes.get(
  "/search",
  readerOptionalAuth(),
  controller.actSearchReaderContent
)
readerRoutes.post(
  "/event/dispatch",
  requireReaderBackend(),
  controller.actDispatchReaderEvents
)
readerRoutes.get(
  "/studio/page/:id",
  requireAuth(),
  controller.actPreviewReaderPageUrl
)
readerRoutes.post("/studio/group", requireAuth(), controller.actCreateReaderGroup)
readerRoutes.get("/studio/group", requireAuth(), controller.actListReaderGroups)
readerRoutes.get(
  "/studio/group/:id/member",
  requireAuth(),
  controller.actListReaderGroupMembers
)
readerRoutes.put(
  "/studio/group/:id/member",
  requireAuth(),
  controller.actManageReaderGroupMember
)
readerRoutes.get("/catalog", readerOptionalAuth(), controller.actListReaderCatalog)
readerRoutes.get("/story/:id", readerOptionalAuth(), controller.actGetReaderStory)
readerRoutes.get(
  "/chapter/:id",
  readerOptionalAuth(),
  controller.actGetReaderChapter
)
readerRoutes.get(
  "/edition/:id/chapter",
  readerOptionalAuth(),
  controller.actListReaderChapters
)
readerRoutes.get(
  "/taxonomy/:kind",
  readerOptionalAuth(),
  controller.actListReaderTaxonomy
)
readerRoutes.get(
  "/story/:id/reference/:kind",
  readerOptionalAuth(),
  controller.actReaderReferences
)
readerRoutes.get("/page/:id", readerOptionalAuth(), controller.actReaderPageUrl)
readerRoutes.get("/cover/:id", readerOptionalAuth(), controller.actReaderCoverUrl)
readerRoutes.post(
  "/access",
  requireAuth({ requiredScopes: ["reader:read"] }),
  controller.actReaderAccess
)
readerRoutes.get("/me/library", requireAuth(), controller.actListReaderLibrary)
readerRoutes.delete("/me/library", requireAuth(), controller.actClearReaderLibrary)
readerRoutes.delete(
  "/me/library/:id",
  requireAuth(),
  controller.actRemoveReaderLibrary
)
readerRoutes.post("/me/import", requireAuth(), controller.actImportReaderGuest)
readerRoutes.get(
  "/me/progress/:id",
  requireAuth(),
  controller.actGetReaderProgress
)
readerRoutes.put("/me/progress", requireAuth(), controller.actSaveReaderProgress)
readerRoutes.get(
  "/me/preference",
  requireAuth(),
  controller.actGetReaderPreference
)
readerRoutes.put(
  "/me/preference",
  requireAuth(),
  controller.actSaveReaderPreference
)
readerRoutes.get("/studio/story", requireAuth(), controller.actListReaderStudio)
readerRoutes.post("/studio/story", requireAuth(), controller.actCreateReaderStory)
readerRoutes.get(
  "/studio/story/:id",
  requireAuth(),
  controller.actPreviewReaderStory
)
readerRoutes.patch(
  "/studio/story/:id",
  requireAuth(),
  controller.actUpdateReaderStory
)
readerRoutes.post(
  "/studio/story/:id/publish",
  requireAuth(),
  controller.actPublishReaderStory
)
readerRoutes.put(
  "/studio/story/:id/editor",
  requireAuth(),
  controller.actManageReaderEditor
)
readerRoutes.post(
  "/studio/story/:id/edition",
  requireAuth(),
  controller.actCreateReaderEdition
)
readerRoutes.post(
  "/studio/story/:id/reference",
  requireAuth(),
  controller.actCreateReaderReference
)
readerRoutes.get(
  "/studio/edition/:id/chapter",
  requireAuth(),
  controller.actListReaderStudioChapters
)
readerRoutes.post(
  "/studio/edition/:id/volume",
  requireAuth(),
  controller.actCreateReaderVolume
)
readerRoutes.post(
  "/studio/edition/:id/chapter",
  requireAuth(),
  controller.actCreateReaderChapter
)
readerRoutes.get(
  "/studio/chapter/:id",
  requireAuth(),
  controller.actPreviewReaderChapter
)
readerRoutes.patch(
  "/studio/chapter/:id",
  requireAuth(),
  controller.actUpdateReaderChapter
)
readerRoutes.post(
  "/studio/chapter/:id/publish",
  requireAuth(),
  controller.actTransitionReaderChapter
)
readerRoutes.get(
  "/studio/chapter/:id/revision",
  requireAuth(),
  controller.actListReaderRevisions
)
readerRoutes.post("/upload", requireAuth(), controller.actCreateReaderUpload)
readerRoutes.patch(
  "/studio/edition/:id",
  requireAuth(),
  controller.actUpdateReaderEdition
)
readerRoutes.patch(
  "/studio/volume/:id",
  requireAuth(),
  controller.actUpdateReaderVolume
)
readerRoutes.get(
  "/studio/story/:id/editor",
  requireAuth(),
  controller.actListReaderEditors
)
readerRoutes.get(
  "/studio/edition/:id/volume",
  requireAuth(),
  controller.actListReaderVolumes
)
readerRoutes.post(
  "/upload/:id/:action",
  requireAuth(),
  controller.actCompleteReaderUpload
)
readerRoutes.post("/report", requireAuth(), controller.actReportReaderContent)
readerRoutes.get(
  "/studio/collaborator",
  requireAuth(),
  controller.actListReaderCollaborators
)
