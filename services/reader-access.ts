import "server-only"
import type { z } from "@gorth-com/structure/cores/zod"
import type { accessInput } from "@/schemas/reader"
import { rawRequireChapterById } from "@/models/chapter"
import { rawRequireEditionById } from "@/models/edition"
import { rawCheckReaderOwner, rawReaderError, type ReaderActor } from "@/models/index"
import { rawAssertReaderWriteAllowed } from "@/services/reader-policy"
import { rawGetReaderStory } from "@/models/story"
import { rawCheckReaderChapterAccess } from "@/models/chapter"
export async function rawReaderAccess(
  actor: ReaderActor,
  v: z.infer<typeof accessInput>
) {
  if (v.action === "appeal") {
    let storyId = v.resourceId
    if (v.resourceType === "chapter") {
      const c = await rawRequireChapterById(v.resourceId),
        e = await rawRequireEditionById(String(c.edition_id))
      storyId = String(e.story_id)
    } else if (v.resourceType !== "story")
      rawReaderError(403, "resource_type_mismatch")
    await rawCheckReaderOwner(actor, storyId)
    return { allowed: true }
  }
  if (v.action !== "read") await rawAssertReaderWriteAllowed(actor)
  if (v.resourceType === "chapter")
    await rawCheckReaderChapterAccess(actor, v.resourceId)
  else {
    const s = await rawGetReaderStory(actor, v.resourceId)
    if (v.resourceType !== "story" && v.resourceType !== s.publication.type)
      rawReaderError(403, "resource_type_mismatch")
  }
  return { allowed: true }
}
