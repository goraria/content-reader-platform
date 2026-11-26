# Gorth Reader client

Reader now includes all 26 page routes from the Suicaodex reference, rebuilt
with Primitive components and deterministic demo data. There are no calls to
WeebDex or MoeTruyen. The existing Gorth SSO flow is retained.

## Pages

| Area           | Routes                                                                                                                                                                           |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Discovery      | `/`, `/latest`, `/recent`, `/advanced-search`, `/random`, `/tag`                                                                                                                 |
| Details        | `/manga/[id]/[[...slug]]`, `/author/[handle]`, `/tag/[id]/[[...slug]]`                                                                                                            |
| Groups         | `/group`, `/group/[id]/[[...slug]]`                                                                                                                                              |
| Reading        | `/chapter/[id]`                                                                                                                                                                  |
| Personal       | `/history`, `/my-library`, `/my-profile`, `/notification/inbox`                                                                                                                  |

Manga and novel share `/info` with a type-specific query such as
**`/info?manga=<story UUID>`** or **`/info?novel=<story UUID>`**. All cards link there;
the old manga detail URLs redirect to it. Optional `edition=<edition UUID>`
selects an edition belonging to that story. `source=moetruyen` preserves the
demo source selection.

Added routes: `/manga` (comics catalog), `/novel`, `/novel/latest`,
`/novel/completed`, `/novel/[id]/character`, `/novel/[id]/glossary`.
Filter novel subtypes with `?type=novel`, `?type=web_novel` or `?type=light_novel`.
Unknown IDs and edition/story mismatches display the 404 page.

Example novel: `/info?novel=2de29614-2b04-520c-946f-99603fb9e917`.
Older `publication-001` / `publication-005` demo aliases remain readable.

## Schema alignment

The server schema is read-only for this UI work; no migration or database push
was performed. Browser read models do not import server/Drizzle code.

- `stories`: `type`, `status`, `rating`, `direction`, `releaseYear`, and
  `originalLanguageCode` follow the existing schema. Catalog types and ratings
  match all nine story types and `everyone/teen/mature/adult`; draft stories
  are not exposed by the public catalog/detail resolver.
- `editions → volumes → chapters`: each demo story has VI/EN editions, their
  own volumes and chapters. Chapter numbers are strings (including `4.5`),
  navigation uses `sortOrder`, not arithmetic on chapter numbers.
- `chapter_contents`: published novel text is rendered as escaped text, not
  injected HTML. Novel chapters have word counts, not invented image pages.
  Light novel includes a `mixed` text/illustration example.
- `novel_manuscripts`: selected edition shows format, word total and copyright.
  `novel_characters` and `novel_glossary_entries` drive the new reference pages,
  with explicit reveal controls for spoiler-marked descriptions. Draft/editorial
  revisions are not exposed in reader pages.
- Local reading states use `planned/reading/completed/on_hold/dropped/rereading`.
  Existing browser demo entries and old `paused` values are normalized on read.

Fields such as author/artist/group names, genres, translated languages and
chapter totals are joined UI projections, not new columns on `stories`.
Cover palettes and community statistics remain explicitly demo-only UI data;
real interactions belong to shared services. Text appearance controls are local
UI state pending the Reader preferences API. No API integration is implied.

## Implementation

- `features/reader/`: reusable home, catalog, detail, chapter, library, account,
  notifications, comments, and cat-gallery screens.
- `layouts/reader-shell.tsx`: Primitive Header, Footer, AppSidebar and SidebarProvider.
  Chapter routes use the canvas layout; browsing does not require a login.
- `components/reader/`: covers, cards, grids, headings and URL-based pagination.
- `services/reader.ts`: replaceable mock catalog/chapter service. The unified
  catalog has 72 publications, 24 per page.
- `lib/reader/`: typed fixtures, navigation and menus. Covers and chapter pages
  are generated SVG illustrations, not externally downloaded artwork.
- `hooks/use-reader-library.ts`: browser-only library and history, validated with
  Zod. Data survives reloads, is capped at 500 entries and is not synced to SSO.

Catalog filters and pagination are encoded in the URL. The chapter reader supports
long-strip, single-page, right-to-left and double-page modes, optional separate
cover, keyboard paging, width controls and novel font sizing.

Comments/replies/likes, system notices and cat favorites are interactive demos
held in memory. Account synchronization and followed-chapter notifications are
explicitly marked as pending. Login/profile use the existing SSO provider; no
second authentication implementation was copied from the reference.

## Shared packages

Prefer `@gorth/primitive/custom/*`; use `@gorth/primitive/default/*` when there is
no custom equivalent. Base UI buttons render links with `render` and
`nativeButton={false}`, not Radix `asChild`.

Icons and toasts use `@gorth/primitive/cores/lucide` and `/cores/sonner`.
UUID and Zod use `@gorth/structure/cores/uuid` and `/cores/zod`.
No dependencies were added for this migration.

## Connecting real data later

Replace the mock service behind the existing `Publication`/`Chapter` contracts.
Use Reader client services with `caller` and the existing server gateway with
`fetcher`, following ecosystem conventions; do not introduce an `/api` prefix.
Keep identity in SSO and route shared interactions to their owning services.
The current demo data is not written to the database.

## Verification

The migrated route dependency graph passes TypeScript and the Reader files pass
ESLint. All 26 routes were checked over local HTTP, including invalid IDs.
Chrome checks cover search, persistent local library/history, double-page reading
and keyboard navigation; desktop/mobile screenshots were checked for overflow.

Unused legacy templates under `components/dashboard`, `components/element` and
`components/provider` were removed. Shared UI continues to come directly from
`@gorth/primitive`, and Reader-specific components remain under
`components/reader`.
