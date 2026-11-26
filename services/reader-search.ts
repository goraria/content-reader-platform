import "server-only"
import { rawReaderPlatformRequest } from "@/services/reader-platform"
import { rawGetReaderStory } from "@/models/story"
import { rawGetReaderChapter } from "@/models/chapter"
import { rawReaderError, type ReaderActor } from "@/models/index"
import { readerSearchResult } from "@/schemas/reader"
export async function rawSearchReaderContent(
  actor: ReaderActor | null,
  query: string
) {
  const raw = await rawReaderPlatformRequest(
      "discovery",
      "/discovery/reader/search",
      "POST",
      { query, limit: 40 }
    ),
    result = readerSearchResult.safeParse(raw)
  if (!result.success) rawReaderError(503, "invalid_search_response")
  const items: {
    id: string
    title: string
    description: string
    url: string
    resourceType: string
  }[] = []
  for (let i = 0; i < result.data.data.length; i += 8)
    await Promise.all(
      result.data.data.slice(i, i + 8).map(async (item) => {
        try {
          if (item.resourceType === "story") {
            const { publication: s } = await rawGetReaderStory(
              actor,
              item.resourceId
            )
            if (
              (String(s.title) + " " + String(s.description ?? ""))
                .toLowerCase()
                .includes(query.toLowerCase())
            )
              items.push({
                id: String(s.id),
                title: String(s.title),
                description: String(s.description ?? "").slice(0, 180),
                url: "/info?story=" + s.id,
                resourceType: "story",
              })
          } else {
            const data = await rawGetReaderChapter(actor, item.resourceId)
            if (
              (
                String(data.chapter.title) +
                " " +
                String(data.content?.text ?? "")
              )
                .toLowerCase()
                .includes(query.toLowerCase())
            )
              items.push({
                id: String(data.chapter.id),
                title:
                  String(data.publication.title) +
                  " — " +
                  String(data.chapter.title),
                description: "Chương " + data.chapter.number,
                url: "/chapter/" + data.chapter.id,
                resourceType: "chapter",
              })
          }
        } catch (e) {
          if (!(
            e &&
            typeof e === "object" &&
            "status" in e &&
            [403, 404].includes(Number(e.status))
          ))
            throw e
        }
      })
    )
  const order = new Map(result.data.data.map((v, i) => [v.resourceId, i]))
  items.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
  return { data: items }
}
