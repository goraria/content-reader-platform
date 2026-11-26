import type { Context } from "hono"
import { z } from "@gorth-com/structure/cores/zod"
import type { ApiEnv } from "@/utils/interface"
import { readerActor, readerJson } from "@/utils/reader-controller"
import * as schema from "@/schemas/reader"
import { rawReaderError } from "@/models/index"
import { rawReaderAccess as readerAccessServices } from "@/services/reader-access"
import { rawGetReaderContributor as getReaderContributorServices } from "@/models/contributor"
export async function actGetReaderContributor(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await getReaderContributorServices(
        z.string().min(1).max(255).parse(c.req.param("id"))
      ),
    },
    200
  )
}
import { rawListReaderCatalog as listReaderCatalogServices, rawGetReaderStory as getReaderStoryServices, rawReaderReferences as readerReferencesServices } from "@/models/story"
import { rawListReaderChapters as listReaderChaptersServices, rawGetReaderChapter as getReaderChapterServices } from "@/models/chapter"
import { rawListReaderTaxonomy as listReaderTaxonomyServices } from "@/models/genre"
import { rawCreateReaderStory as createReaderStoryServices, rawUpdateReaderStory as updateReaderStoryServices, rawPublishReaderStory as publishReaderStoryServices, rawListReaderStudio as listReaderStudioServices, rawCreateReaderReference as createReaderReferenceServices } from "@/models/story"
import { rawCreateReaderEdition as createReaderEditionServices, rawUpdateReaderEdition as updateReaderEditionServices } from "@/models/edition"
import { rawCreateReaderVolume as createReaderVolumeServices, rawUpdateReaderVolume as updateReaderVolumeServices, rawListReaderVolumes as listReaderVolumesServices } from "@/models/volume"
import { rawListReaderEditors as listReaderEditorsServices, rawManageReaderEditor as manageReaderEditorServices } from "@/models/reader-editor"
import { rawCreateReaderChapter as createReaderChapterServices, rawUpdateReaderChapter as updateReaderChapterServices, rawTransitionReaderChapter as transitionReaderChapterServices } from "@/models/chapter"
import { rawListReaderRevisions as listReaderRevisionsServices } from "@/models/novel-chapter-revision"
import { rawListReaderCollaborators as listReaderCollaboratorsServices } from "@/models/user"
import { rawGetReaderProgress as getReaderProgressServices, rawSaveReaderProgress as saveReaderProgressServices, rawListReaderLibrary as listReaderLibraryServices, rawRemoveReaderLibrary as removeReaderLibraryServices, rawClearReaderLibrary as clearReaderLibraryServices, rawImportReaderGuest as importReaderGuestServices } from "@/models/reading-progress"
import { rawGetReaderPreference as getReaderPreferenceServices, rawSaveReaderPreference as saveReaderPreferenceServices } from "@/models/reader-preference"
import {
  rawCreateReaderUpload as createReaderUploadServices,
  rawCompleteReaderUpload as completeReaderUploadServices,
  rawReaderPageUrl as readerPageUrlServices,
  rawReaderCoverUrl as readerCoverUrlServices,
  rawReaderStorageCredential as readerStorageCredentialServices,
} from "@/services/reader-media"
import { rawReaderPlatformRequest } from "@/services/reader-platform"
import { rawAssertReaderWriteAllowed } from "@/services/reader-policy"
import { rawReadAppCredentials } from "@/models/session"
import { rawListReaderGroups as listReaderGroupsServices } from "@/models/reader-group-member"
export async function actListReaderGroups(c: Context<ApiEnv>) {
  return c.json(await listReaderGroupsServices((await readerActor(c))!), 200)
}
import { rawSearchReaderContent as searchReaderContentServices } from "@/services/reader-search"
export async function actSearchReaderContent(c: Context<ApiEnv>) {
  const q = schema.readerPageQuery.parse(c.req.query())
  if (q.q.length < 2) rawReaderError(400, "search_query_too_short")
  return c.json(
    await searchReaderContentServices(await readerActor(c, true), q.q),
    200
  )
}
import { rawDispatchReaderEvents as dispatchReaderEventsServices } from "@/models/reader-outbox"
import {
  rawCreateReaderGroup as createReaderGroupServices,
  rawListReaderGroupMembers as listReaderGroupMembersServices,
  rawManageReaderGroupMember as manageReaderGroupMemberServices,
} from "@/models/reader-group-member"
export async function actDispatchReaderEvents(c: Context<ApiEnv>) {
  return c.json(await dispatchReaderEventsServices(), 200)
}
export async function actCreateReaderGroup(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await createReaderGroupServices(
        (await readerActor(c))!,
        schema.groupInput.parse(await readerJson(c))
      ),
    },
    201
  )
}
export async function actListReaderGroupMembers(c: Context<ApiEnv>) {
  return c.json(
    await listReaderGroupMembersServices(
      (await readerActor(c))!,
      id(c),
      page(c)
    ),
    200
  )
}
export async function actManageReaderGroupMember(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await manageReaderGroupMemberServices(
        (await readerActor(c))!,
        id(c),
        schema.groupMemberInput.parse(await readerJson(c))
      ),
    },
    200
  )
}
const id = (c: Context<ApiEnv>) => schema.readerId.parse(c.req.param("id"))
export async function actListReaderVolumes(c: Context<ApiEnv>) {
  return c.json(
    await listReaderVolumesServices((await readerActor(c))!, id(c), page(c)),
    200
  )
}
export async function actListReaderEditors(c: Context<ApiEnv>) {
  return c.json(
    await listReaderEditorsServices((await readerActor(c))!, id(c), page(c)),
    200
  )
}
const page = (c: Context<ApiEnv>) =>
  schema.readerPageQuery.parse(c.req.query()).page
export async function actListReaderCatalog(c: Context<ApiEnv>) {
  return c.json(
    await listReaderCatalogServices(await readerActor(c, true), c.req.query()),
    200
  )
}
export async function actGetReaderStory(c: Context<ApiEnv>) {
  return c.json(
    { data: await getReaderStoryServices(await readerActor(c, true), id(c)) },
    200
  )
}
export async function actListReaderChapters(c: Context<ApiEnv>) {
  return c.json(
    await listReaderChaptersServices(
      await readerActor(c, true),
      id(c),
      page(c)
    ),
    200
  )
}
export async function actGetReaderChapter(c: Context<ApiEnv>) {
  return c.json(
    { data: await getReaderChapterServices(await readerActor(c, true), id(c)) },
    200
  )
}
export async function actListReaderTaxonomy(c: Context<ApiEnv>) {
  const q = schema.readerPageQuery.parse(c.req.query())
  return c.json(
    await listReaderTaxonomyServices(
      z.enum(["tag", "genre", "person", "group"]).parse(c.req.param("kind")),
      q.q,
      q.page
    ),
    200
  )
}
export async function actReaderReferences(c: Context<ApiEnv>) {
  return c.json(
    await readerReferencesServices(
      await readerActor(c, true),
      id(c),
      schema.readerReferenceKind.parse(c.req.param("kind")),
      page(c)
    ),
    200
  )
}
export async function actReaderAccess(c: Context<ApiEnv>) {
  const v = schema.accessInput.parse(await readerJson(c)),
    actor = (await readerActor(c))!
  return c.json(await readerAccessServices(actor, v), 200)
}
export async function actListReaderStudio(c: Context<ApiEnv>) {
  return c.json(
    await listReaderStudioServices((await readerActor(c))!, page(c)),
    200
  )
}
export async function actPreviewReaderStory(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await getReaderStoryServices((await readerActor(c))!, id(c), true),
    },
    200
  )
}
export async function actPreviewReaderChapter(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await getReaderChapterServices(
        (await readerActor(c))!,
        id(c),
        true
      ),
    },
    200
  )
}
export async function actListReaderStudioChapters(c: Context<ApiEnv>) {
  return c.json(
    await listReaderChaptersServices(
      (await readerActor(c))!,
      id(c),
      page(c),
      true
    ),
    200
  )
}
export async function actCreateReaderStory(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await createReaderStoryServices(
        (await readerActor(c))!,
        schema.storyInput.parse(await readerJson(c))
      ),
    },
    201
  )
}
export async function actUpdateReaderStory(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await updateReaderStoryServices(
        (await readerActor(c))!,
        id(c),
        schema.storyUpdate.parse(await readerJson(c))
      ),
    },
    200
  )
}
export async function actPublishReaderStory(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await publishReaderStoryServices(
        (await readerActor(c))!,
        id(c),
        schema.publicationAction.parse(await readerJson(c))
      ),
    },
    200
  )
}
export async function actCreateReaderEdition(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await createReaderEditionServices(
        (await readerActor(c))!,
        id(c),
        schema.editionInput.parse(await readerJson(c))
      ),
    },
    201
  )
}
export async function actCreateReaderVolume(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await createReaderVolumeServices(
        (await readerActor(c))!,
        id(c),
        schema.volumeInput.parse(await readerJson(c))
      ),
    },
    201
  )
}
export async function actUpdateReaderEdition(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await updateReaderEditionServices(
        (await readerActor(c))!,
        id(c),
        schema.editionUpdate.parse(await readerJson(c))
      ),
    },
    200
  )
}
export async function actUpdateReaderVolume(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await updateReaderVolumeServices(
        (await readerActor(c))!,
        id(c),
        schema.volumeUpdate.parse(await readerJson(c))
      ),
    },
    200
  )
}
export async function actCreateReaderChapter(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await createReaderChapterServices(
        (await readerActor(c))!,
        id(c),
        schema.chapterInput.parse(await readerJson(c))
      ),
    },
    201
  )
}
export async function actUpdateReaderChapter(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await updateReaderChapterServices(
        (await readerActor(c))!,
        id(c),
        schema.chapterUpdate.parse(await readerJson(c))
      ),
    },
    200
  )
}
export async function actTransitionReaderChapter(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await transitionReaderChapterServices(
        (await readerActor(c))!,
        id(c),
        schema.publicationAction.parse(await readerJson(c))
      ),
    },
    200
  )
}
export async function actListReaderRevisions(c: Context<ApiEnv>) {
  return c.json(
    await listReaderRevisionsServices((await readerActor(c))!, id(c), page(c)),
    200
  )
}
export async function actManageReaderEditor(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await manageReaderEditorServices(
        (await readerActor(c))!,
        id(c),
        schema.editorInput.parse(await readerJson(c))
      ),
    },
    200
  )
}
export async function actCreateReaderReference(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await createReaderReferenceServices(
        (await readerActor(c))!,
        id(c),
        schema.referenceInput.parse(await readerJson(c))
      ),
    },
    201
  )
}
export async function actGetReaderProgress(c: Context<ApiEnv>) {
  return c.json(
    { data: await getReaderProgressServices((await readerActor(c))!, id(c)) },
    200
  )
}
export async function actSaveReaderProgress(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await saveReaderProgressServices(
        (await readerActor(c))!,
        schema.progressInput.parse(await readerJson(c))
      ),
    },
    200
  )
}
export async function actListReaderLibrary(c: Context<ApiEnv>) {
  return c.json(
    await listReaderLibraryServices(
      (await readerActor(c))!,
      c.req.query("history") === "true",
      page(c)
    ),
    200
  )
}
export async function actRemoveReaderLibrary(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await removeReaderLibraryServices(
        (await readerActor(c))!,
        id(c),
        c.req.query("history") === "true"
      ),
    },
    200
  )
}
export async function actClearReaderLibrary(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await clearReaderLibraryServices(
        (await readerActor(c))!,
        c.req.query("history") === "true"
      ),
    },
    200
  )
}
export async function actImportReaderGuest(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await importReaderGuestServices(
        (await readerActor(c))!,
        schema.importInput.parse(await readerJson(c))
      ),
    },
    200
  )
}
export async function actGetReaderPreference(c: Context<ApiEnv>) {
  return c.json(
    { data: await getReaderPreferenceServices((await readerActor(c))!) },
    200
  )
}
export async function actSaveReaderPreference(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await saveReaderPreferenceServices(
        (await readerActor(c))!,
        schema.preferenceInput.parse(await readerJson(c))
      ),
    },
    200
  )
}
async function delegatedToken(c: Context<ApiEnv>) {
  const header = c.req.header("authorization")
  if (header?.startsWith("Bearer ")) return header.slice(7)
  const credentials = await rawReadAppCredentials(c.req.raw.headers, true)
  if (!credentials) rawReaderError(401, "unauthorized")
  return credentials.credentials.accessToken
}
export async function actCreateReaderUpload(c: Context<ApiEnv>) {
  await rawAssertReaderWriteAllowed((await readerActor(c))!)
  return c.json(
    {
      data: await createReaderUploadServices(
        schema.uploadInput.parse(await readerJson(c)),
        await delegatedToken(c)
      ),
    },
    201
  )
}
export async function actCompleteReaderUpload(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await completeReaderUploadServices(
        id(c),
        await delegatedToken(c),
        schema.readerUploadAction.parse(c.req.param("action")) === "abort"
      ),
    },
    200
  )
}
export async function actReaderPageUrl(c: Context<ApiEnv>) {
  const link = await readerPageUrlServices(await readerActor(c, true), id(c))
  return c.redirect(link.url, 302)
}
export async function actPreviewReaderPageUrl(c: Context<ApiEnv>) {
  const link = await readerPageUrlServices(await readerActor(c), id(c), true)
  return c.redirect(link.url, 302)
}
export async function actReaderCoverUrl(c: Context<ApiEnv>) {
  const link = await readerCoverUrlServices(await readerActor(c, true), id(c))
  return c.redirect(link.url, 302)
}
export async function actReaderStorageCredential(c: Context<ApiEnv>) {
  const v = schema.readerStorageInput.parse(await readerJson(c))
  return c.json(readerStorageCredentialServices(v.bucketName), 200)
}
export async function actReportReaderContent(c: Context<ApiEnv>) {
  const v = schema.reportInput.parse(await readerJson(c)),
    actor = (await readerActor(c))!
  if (v.resourceType === "chapter")
    await getReaderChapterServices(actor, v.resourceId)
  else await getReaderStoryServices(actor, v.resourceId)
  return c.json(
    await rawReaderPlatformRequest(
      "insight",
      "/insight/moderation/report",
      "POST",
      {
        resourceType: v.resourceType,
        resourceId: v.resourceId,
        reason: "copyright_or_safety",
        details: v.reason,
      },
      await delegatedToken(c)
    ),
    201
  )
}
export async function actListReaderCollaborators(c: Context<ApiEnv>) {
  const q = schema.readerPageQuery.parse(c.req.query())
  return c.json(
    {
      data: await listReaderCollaboratorsServices(q.q, q.page),
    },
    200
  )
}
