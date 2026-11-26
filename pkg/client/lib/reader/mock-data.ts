import { v5 } from "@gorth/structure/cores/uuid"
import type {
  CoverPalette,
  Creator,
  Publication,
  PublicationGroup,
  PublicationKind,
  PublicationStatus,
} from "@/lib/reader/types"

export function readerMockId(value: string) {
  return v5(`gorth-reader-demo:${value}`, v5.URL)
}

const titles = [
  "The Cartographer of Silent Stars",
  "A Garden Beyond Winter",
  "Clockwork Moon",
  "Letters from the Last Library",
  "The Fox and the Glass City",
  "When the Rain Remembers",
  "The Alchemist's Second Spring",
  "Tales of the Azure Railway",
  "Astra of the Forgotten Sea",
  "The House at Lantern Hill",
  "Paper Wings Over Kyoto",
  "The Night We Borrowed Time",
] as const

const subtitles = [
  "Afterlight",
  "Blue Hour",
  "First Edition",
  "Northern Route",
  "Parallel Story",
  "Red Thread",
] as const

const descriptions = [
  "A patient journey through lost cities, unlikely friendships, and the stories people leave behind.",
  "An ambitious apprentice discovers that every promise has a price and every map hides a door.",
  "A quiet character drama about memory, family, and choosing a future when the past refuses to fade.",
  "Rival explorers cross a changing world in search of an archive said to contain tomorrow's history.",
] as const

const genres = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Fantasy",
  "Mystery",
  "Romance",
  "Science Fiction",
  "Slice of Life",
  "Supernatural",
] as const

const tags = [
  "Found Family",
  "Slow Burn",
  "Magic",
  "Time Travel",
  "School Life",
  "Post-apocalyptic",
  "Coming of Age",
  "Political Intrigue",
  "Cozy",
  "Isekai",
] as const

const palettes: CoverPalette[] = [
  { from: "#172554", via: "#2563eb", to: "#67e8f9", accent: "#fef08a" },
  { from: "#3b0764", via: "#9333ea", to: "#f0abfc", accent: "#fef3c7" },
  { from: "#4c0519", via: "#e11d48", to: "#fda4af", accent: "#fef9c3" },
  { from: "#052e16", via: "#16a34a", to: "#86efac", accent: "#fde68a" },
  { from: "#431407", via: "#ea580c", to: "#fdba74", accent: "#fef08a" },
  { from: "#082f49", via: "#0891b2", to: "#a5f3fc", accent: "#fef3c7" },
  { from: "#27272a", via: "#52525b", to: "#d4d4d8", accent: "#f5d0fe" },
  { from: "#312e81", via: "#6366f1", to: "#c7d2fe", accent: "#fef08a" },
] as const

export const creators: Creator[] = [
  ["hana-mori", "Hana Mori"],
  ["minh-anh", "Minh Anh"],
  ["rowan-lee", "Rowan Lee"],
  ["akira-sato", "Akira Sato"],
  ["elena-vale", "Elena Vale"],
  ["noah-park", "Noah Park"],
  ["mai-ly", "Mai Ly"],
  ["theo-wren", "Theo Wren"],
].map(([slug, name], index) => ({
  id: readerMockId(`creator-${index + 1}`),
  slug,
  name,
  biography: `${name} writes character-led stories that blend imaginative worlds with everyday emotions.`,
}))

export const publicationGroups: PublicationGroup[] = [
  ["north-star", "North Star Studio"],
  ["paper-crane", "Paper Crane"],
  ["moonlit", "Moonlit Library"],
  ["blue-archive", "Blue Archive Team"],
  ["chapter-zero", "Chapter Zero"],
  ["quiet-pages", "Quiet Pages"],
].map(([slug, name], index) => ({
  id: readerMockId(`group-${index + 1}`),
  slug,
  name,
  description: `${name} publishes carefully edited translations and original releases for the Gorth Reader community.`,
}))

const kinds: PublicationKind[] = [
  "manga",
  "manhwa",
  "manhua",
  "comic",
  "novel",
  "web_novel",
  "light_novel",
  "webtoon",
  "one_shot",
]
const statuses: PublicationStatus[] = [
  "ongoing",
  "ongoing",
  "completed",
  "ongoing",
  "hiatus",
  "completed",
]

function selectPair<T>(items: readonly T[], index: number, stride = 1) {
  const first = items[index % items.length]
  const second = items[(index + stride) % items.length]
  return first === second ? [first] : [first, second]
}

function fixedDate(textIndex: number) {
  const base = Date.UTC(2026, 7, 31, 12, 0, 0)
  return new Date(base - textIndex * 86_400_000).toISOString()
}

export const publications: Publication[] = Array.from(
  { length: 72 },
  (_, index) => {
    const serial = index + 1
    const baseTitle = titles[index % titles.length]
    const subtitle = subtitles[Math.floor(index / titles.length)]
    const title =
      index < titles.length ? baseTitle : `${baseTitle}: ${subtitle}`
    const chapterCount = 8 + ((index * 7) % 68)
    const createdOffset = 90 + index * 3
    const updatedOffset = index % 45

    return {
      id: readerMockId(`story-${serial}`),
      slug: `${baseTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")}-${serial}`,
      title,
      alternativeTitles: [
        `${baseTitle} ${serial}`,
        `Project ${String(serial).padStart(3, "0")}`,
      ],
      description: descriptions[index % descriptions.length],
      type: kinds[index % kinds.length],
      status: statuses[index % statuses.length],
      rating:
        index % 11 === 0 ? "mature" : index % 5 === 0 ? "teen" : "everyone",
      releaseYear: 2014 + (index % 13),
      originalLanguageCode: ["ja", "ko", "zh", "en", "vi"][index % 5],
      direction:
        kinds[index % kinds.length] === "manga"
          ? "right_to_left"
          : kinds[index % kinds.length] === "webtoon"
            ? "vertical"
            : "left_to_right",
      translatedLanguages: ["vi", "en"],
      genres: selectPair(genres, index, 4),
      tags: selectPair(tags, index * 2, 3),
      authors: [creators[index % creators.length]],
      artists: [creators[(index + 3) % creators.length]],
      groups: [publicationGroups[index % publicationGroups.length]],
      chapterCount,
      latestChapter: chapterCount,
      featured: index < 8,
      cover: palettes[index % palettes.length],
      stats: {
        rating: Number((3.6 + ((index * 13) % 14) / 10).toFixed(1)),
        views: 8_400 + index * 17_311,
        follows: 480 + index * 397,
        comments: 16 + index * 23,
      },
      createdAt: fixedDate(createdOffset),
      updatedAt: fixedDate(updatedOffset),
    }
  }
)
