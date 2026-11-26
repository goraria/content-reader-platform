import { readerMockId } from "@/lib/reader/mock-data"
import {
  isNovel,
  type Publication,
  type Edition,
  type Volume,
  type Chapter,
  type ChapterContent,
  type NovelManuscript,
  type NovelCharacter,
  type NovelGlossaryEntry,
} from "@/lib/reader/types"

// Demo projections of existing Reader tables; no database writes or server imports.
export function mockEditions(story: Publication): Edition[] {
  return ["vi", "en"].map((languageCode, index) => ({
    id: readerMockId(`${story.id}:edition:${languageCode}`),
    storyId: story.id,
    title: index === 0 ? "Bản tiếng Việt" : "English edition",
    languageCode,
    type: index === 0 ? "fan_translation" : "official",
    isPrimary: index === 0,
  }))
}

export function mockVolumes(story: Publication, edition: Edition): Volume[] {
  return Array.from(
    { length: Math.ceil(story.chapterCount / 12) },
    (_, index) => ({
      id: readerMockId(`${edition.id}:volume:${index}`),
      editionId: edition.id,
      number: String(index + 1),
      sortOrder: index,
      title: `Tập ${index + 1}`,
    })
  )
}

export function mockText(
  story: Publication,
  number: string,
  languageCode = "vi"
) {
  if (languageCode === "en")
    return [
      `Chapter ${number} — ${story.title}`,
      "The city woke beneath a thin veil of mist. An opened the old notebook and found a line in someone else's handwriting: Find the door before the final bell.",
      `This was day ${number} of the journey. ${story.description} No map showed the road ahead, but the blue ink still pointed toward the library.`,
      "Do we have enough time? Linh asked. An folded the map and listened to the slow, clear bells across the square.",
      "At the library steps, the keeper was waiting. He offered a small key without asking where they had come from. Some stories, he said, must be read to the very end.",
      "The door opened. Light spilled across the unfinished page, and their journey began again.",
    ].join("\n\n")
  return [
    `Chương ${number} — ${story.title}`,
    `Buổi sớm, thành phố thức dậy dưới lớp sương mỏng. An mở cuốn sổ cũ và nhìn thấy một dòng chữ không thuộc về mình: “Hãy tìm cánh cửa trước khi tiếng chuông cuối cùng vang lên.”`,
    `Đó là ngày thứ ${number} của chuyến đi. ${story.description} Con đường phía trước chưa có trên bất cứ tấm bản đồ nào, nhưng những dấu mực xanh vẫn dẫn về phía thư viện.`,
    `“Chúng ta còn thời gian không?” Linh hỏi. An gấp bản đồ, đặt nó vào túi áo rồi mỉm cười. Tiếng chuông từ quảng trường vọng qua những mái nhà, chậm rãi và rõ ràng.`,
    `Họ đi qua khu chợ đã vắng người, qua cây cầu đá có những cái tên bị xóa nhòa. Mỗi nơi lại giữ một mảnh ký ức về thành phố trước khi những cánh cửa biến mất.`,
    `Ở bậc thềm thư viện, một người giữ sách đang chờ. Ông không hỏi họ từ đâu đến. Ông chỉ đưa ra một chiếc chìa khóa nhỏ và nói rằng có những câu chuyện phải tự mình đọc đến cuối.`,
    `An quay lại nhìn Linh. Cô gật đầu. Cánh cửa mở ra, và ánh sáng phía bên kia tràn qua trang giấy còn bỏ dở.`,
  ].join("\n\n")
}

export function mockChapters(story: Publication, edition: Edition): Chapter[] {
  const volumes = mockVolumes(story, edition)
  return Array.from({ length: story.chapterCount }, (_, index) => {
    const number = index === 4 ? "4.5" : String(index + 1)
    const textual = isNovel(story.type)
    const mixed = story.type === "light_novel" && index === 0
    return {
      id: readerMockId(`${edition.id}:chapter:${index}`),
      editionId: edition.id,
      volumeId: volumes[Math.floor(index / 12)].id,
      volume: volumes[Math.floor(index / 12)].number,
      number,
      sortOrder: index,
      title: [
        "Chuyến khởi hành",
        "Lời hứa",
        "Những lá thư",
        "Phía bên kia chân trời",
      ][index % 4],
      languageCode: edition.languageCode,
      contentType: mixed ? "mixed" : textual ? "text" : "images",
      status: "published",
      pageCount: mixed ? 1 : textual ? 0 : 12 + (index % 5),
      wordCount: textual
        ? mockText(story, number, edition.languageCode).split(/\s+/).length
        : null,
      group: story.groups[0],
      publishedAt: new Date(
        Date.parse(story.createdAt) + index * 86400000
      ).toISOString(),
    }
  })
}

export function mockChapterContent(
  story: Publication,
  chapter: Chapter
): ChapterContent | null {
  if (chapter.contentType === "images") return null
  return {
    id: readerMockId(`${chapter.id}:content`),
    chapterId: chapter.id,
    format: "plain_text",
    text: mockText(story, chapter.number, chapter.languageCode),
    structuredContent: null,
  }
}

export function mockManuscript(
  story: Publication,
  edition: Edition
): NovelManuscript | null {
  if (!isNovel(story.type)) return null
  return {
    id: readerMockId(`${edition.id}:manuscript`),
    editionId: edition.id,
    format:
      story.type === "web_novel"
        ? "web_serial"
        : story.type === "light_novel"
          ? "print"
          : "ebook",
    synopsis: story.description,
    copyright:
      "Gorth Reader · Nội dung minh họa, không phải tác phẩm xuất bản.",
    totalWordCount: mockChapters(story, edition).reduce(
      (total, chapter) => total + (chapter.wordCount ?? 0),
      0
    ),
  }
}

export function mockCharacters(story: Publication): NovelCharacter[] {
  if (!isNovel(story.type)) return []
  const chapters = mockChapters(story, mockEditions(story)[0])
  return ["An", "Linh", "Người giữ sách", "Người vẽ bản đồ"].map(
    (name, index) => ({
      id: readerMockId(`${story.id}:character:${index}`),
      storyId: story.id,
      slug: `character-${index + 1}`,
      name,
      aliases: [],
      description: `${name} là một nhân vật trong ${story.title}, gắn với những bí mật của thư viện và chuyến hành trình.`,
      firstAppearanceChapterId: index < 2 ? null : chapters[index].id,
    })
  )
}

export function mockGlossary(story: Publication): NovelGlossaryEntry[] {
  if (!isNovel(story.type)) return []
  const chapters = mockChapters(story, mockEditions(story)[0])
  return [
    "Thư viện ký ức",
    "Mực xanh",
    "Cánh cửa cuối cùng",
    "Chiếc chìa khóa",
  ].map((term, index) => ({
    id: readerMockId(`${story.id}:glossary:${index}`),
    storyId: story.id,
    term,
    normalizedTerm: term.toLowerCase(),
    languageCode: "vi",
    definition: `${term} là một khái niệm quan trọng trong thế giới của ${story.title}.`,
    aliases: [],
    spoilerChapterId: index < 2 ? null : chapters[index].id,
  }))
}
