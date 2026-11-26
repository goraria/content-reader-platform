"use client"
import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@gorth-com/primitive/custom/button"
import { Input } from "@gorth-com/primitive/default/input"
import { Textarea } from "@gorth-com/primitive/default/textarea"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card"
import { NavIdentity } from "@gorth-com/primitive/dashboard/nav-user"
import { toast } from "@gorth-com/primitive/custom/toast"
import { ReaderState } from "@/components/reader/state"
import {
  EditionMetadata,
  VolumeMetadata,
  type ReaderVolume,
} from "@/components/reader/publication-metadata"
import { UploadPages, type EditorPage } from "@/components/reader/upload-pages"
import { useReaderQuery, readerMutation } from "@/queries/reader"
import { useAuth } from "@/hooks/use-auth"
import { useReaderUnsaved } from "@/hooks/use-reader-unsaved"
import {
  publicationKinds,
  contentRatings,
  type PublicationData,
  type Chapter,
  type ChapterData,
} from "@/utils/reader-types"
function message(e: unknown) {
  toast.add({
    type: "error",
    description: e instanceof Error ? e.message : "Không lưu được thay đổi",
  })
}
function LoginGate() {
  return <p>Đăng nhập để dùng bàn xuất bản.</p>
}
export function ReaderStudio() {
  const auth = useAuth(),
    router = useRouter(),
    [page, setPage] = useState(1),
    q = useReaderQuery<{
      data: { id: string; title: string; publishingState: string }[]
    }>("/reader/studio/story", { page }, true, true),
    [title, setTitle] = useState(""),
    [slug, setSlug] = useState(""),
    [type, setType] = useState("novel"),
    [busy, setBusy] = useState(false)
  async function create() {
    setBusy(true)
    try {
      const row = await readerMutation<{ id: string }>("/reader/studio/story", {
        title,
        slug,
        type,
      })
      router.push("/studio/" + row.id)
    } catch (e) {
      message(e)
    } finally {
      setBusy(false)
    }
  }
  if (!auth.authenticated && !auth.loading) return <LoginGate />
  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold">Bàn xuất bản</h1>
      <Card>
        <CardHeader>
          <CardTitle>Tạo bản thảo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input
            aria-label="Tên tác phẩm"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tên tác phẩm"
          />
          <Input
            aria-label="Slug tác phẩm"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="ten-tac-pham"
          />
          <select
            aria-label="Loại tác phẩm"
            className="h-9 rounded-md border bg-background px-2"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {publicationKinds.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <Button
            disabled={busy || !title || !slug}
            onClick={() => void create()}
          >
            Tạo bản thảo
          </Button>
        </CardContent>
      </Card>
      <ReaderState
        loading={q.isLoading || auth.loading}
        error={q.isError}
        retry={() => void q.refetch()}
      />
      {q.data?.data.map((s) => (
        <Link
          key={s.id}
          href={"/studio/" + s.id}
          className="block rounded-lg border p-4"
        >
          <NavIdentity
            user={{ name: s.title }}
            description={s.publishingState}
          />
        </Link>
      ))}
      <div className="flex gap-2">
        <Button
          disabled={page === 1}
          variant="outline"
          onClick={() => setPage((v) => v - 1)}
        >
          Trang trước
        </Button>
        <Button
          disabled={(q.data?.data.length ?? 0) < 40}
          variant="outline"
          onClick={() => setPage((v) => v + 1)}
        >
          Trang sau
        </Button>
      </div>
      <Link href="/studio/group" className="inline-flex rounded border p-2">
        Quản lý nhóm dịch
      </Link>
    </section>
  )
}
export function ReaderStudioStory({ id }: { id: string }) {
  const q = useReaderQuery<{ data: PublicationData }>(
    "/reader/studio/story/" + id,
    {},
    true,
    true
  )
  return (
    <>
      <ReaderState
        loading={q.isLoading}
        error={q.isError}
        retry={() => void q.refetch()}
      />
      {q.data && (
        <StoryDesk key={q.data.data.publication.version} data={q.data.data} />
      )}
    </>
  )
}
function StoryDesk({ data }: { data: PublicationData }) {
  const s = data.publication,
    owner = Boolean(data.permissions?.manage),
    [title, setTitle] = useState(s.title),
    [description, setDescription] = useState(s.description ?? ""),
    [rightsStatus, setRightsStatus] = useState(s.rightsStatus),
    [rightsStatement, setRightsStatement] = useState(s.rightsStatement),
    [sourceUrl, setSourceUrl] = useState(s.sourceUrl ?? ""),
    [rating, setRating] = useState(s.rating),
    [selected, setSelected] = useState(data.editions[0]?.id ?? ""),
    [chapterPage, setChapterPage] = useState(1),
    [selectedVolume, setSelectedVolume] = useState(""),
    volumes = useReaderQuery<{ data: ReaderVolume[] }>(
      "/reader/studio/edition/" + selected + "/volume",
      {},
      Boolean(selected),
      true
    ),
    [editorPage, setEditorPage] = useState(1),
    editors = useReaderQuery<{
      data: {
        id: string
        userId: string | null
        groupId: string | null
        name: string
        language: string
        role: string
      }[]
    }>(
      "/reader/studio/story/" + s.id + "/editor",
      { page: editorPage },
      owner,
      true
    ),
    [uploading, setUploading] = useState(false),
    chapters = useReaderQuery<{ data: Chapter[]; hasMore: boolean }>(
      "/reader/studio/edition/" + selected + "/chapter",
      { page: chapterPage },
      Boolean(selected),
      true
    ),
    [busy, setBusy] = useState(false),
    [editionTitle, setEditionTitle] = useState(""),
    [editionSlug, setEditionSlug] = useState(""),
    [language, setLanguage] = useState("vi"),
    [group, setGroup] = useState(""),
    [groupSearch, setGroupSearch] = useState(""),
    groups = useReaderQuery<{ data: { id: string; name: string }[] }>(
      "/reader/taxonomy/group",
      { q: groupSearch }
    ),
    [number, setNumber] = useState(""),
    [chapterTitle, setChapterTitle] = useState(""),
    [contentType, setContentType] = useState<"text" | "images" | "mixed">(
      ["novel", "web_novel", "light_novel"].includes(s.type) ? "text" : "images"
    ),
    [text, setText] = useState(""),
    [pages, setPages] = useState<EditorPage[]>([]),
    [person, setPerson] = useState(""),
    [role, setRole] = useState("editor"),
    [grantLanguage, setGrantLanguage] = useState("vi"),
    [peopleSearch, setPeopleSearch] = useState(""),
    people = useReaderQuery<{ data: { id: string; name: string }[] }>(
      "/reader/studio/collaborator",
      { q: peopleSearch },
      owner,
      true
    ),
    [sourceNote, setSourceNote] = useState(""),
    [volume, setVolume] = useState(""),
    [volumeTitle, setVolumeTitle] = useState(""),
    [referenceName, setReferenceName] = useState(""),
    [referenceText, setReferenceText] = useState(""),
    [referenceKind, setReferenceKind] = useState("character")
  async function act(
    path: string,
    body: unknown,
    method: "POST" | "PATCH" | "PUT" = "POST"
  ) {
    setBusy(true)
    try {
      await readerMutation(path, body, method)
      toast.add({ type: "success", description: "Đã lưu" })
    } catch (e) {
      message(e)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-bold">{s.title}</h1>
      <p>
        {s.publishingState} · revision {s.version}
      </p>
      {owner && (
        <Card>
          <CardHeader>
            <CardTitle>Thông tin và quyền nội dung</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              aria-label="Tên tác phẩm"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Textarea
              aria-label="Mô tả"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <select
              aria-label="Nhãn độ tuổi"
              className="h-9 rounded-md border bg-background px-2"
              value={rating}
              onChange={(e) => setRating(e.target.value as typeof rating)}
            >
              {contentRatings.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            <select
              aria-label="Quyền nội dung"
              className="h-9 rounded-md border bg-background px-2"
              value={rightsStatus}
              onChange={(e) => setRightsStatus(e.target.value)}
            >
              {[
                "unknown",
                "owned",
                "licensed",
                "permission",
                "public_domain",
              ].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            <Textarea
              aria-label="Chứng cứ/quyền sử dụng"
              value={rightsStatement}
              onChange={(e) => setRightsStatement(e.target.value)}
              placeholder="Quyền sử dụng, tác giả, đơn vị cấp phép…"
            />
            <Input
              aria-label="URL chứng cứ hoặc nguồn"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://…"
            />
            <p className="text-sm text-muted-foreground">
              Nguồn bên thứ ba cần quản trị viên kiểm tra trước khi xuất bản.
              Việc sửa tác phẩm đã xuất bản đưa tác phẩm về bản nháp.
            </p>
            <div className="flex gap-2">
              <Button
                disabled={busy}
                onClick={() =>
                  void act(
                    "/reader/studio/story/" + s.id,
                    {
                      version: s.version,
                      title,
                      description,
                      rating,
                      rightsStatus,
                      rightsStatement,
                      sourceUrl,
                    },
                    "PATCH"
                  )
                }
              >
                Lưu thông tin
              </Button>
              {["publish", "hide", "remove"].map((action) => (
                <Button
                  key={action}
                  disabled={busy}
                  variant="outline"
                  onClick={() => {
                    if (
                      action === "remove" &&
                      !window.confirm("Gỡ tác phẩm này?")
                    )
                      return
                    void act("/reader/studio/story/" + s.id + "/publish", {
                      version: s.version,
                      action,
                    })
                  }}
                >
                  {action === "publish"
                    ? "Xuất bản"
                    : action === "hide"
                      ? "Ẩn tác phẩm"
                      : "Gỡ tác phẩm"}
                </Button>
              ))}
            </div>
            <p className="font-medium">Ảnh bìa</p>
            <UploadPages
              maxFiles={1}
              pages={[]}
              onChange={(assets) => {
                if (assets[0])
                  void act(
                    "/reader/studio/story/" + s.id,
                    { version: s.version, coverAssetId: assets[0].assetId },
                    "PATCH"
                  )
              }}
            />
          </CardContent>
        </Card>
      )}
      {owner && (
        <Card>
          <CardHeader>
            <CardTitle>Thêm phiên bản và cấp quyền ngôn ngữ</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              aria-label="Tên phiên bản"
              value={editionTitle}
              onChange={(e) => setEditionTitle(e.target.value)}
              placeholder="Bản tiếng Việt"
            />
            <Input
              aria-label="Slug phiên bản"
              value={editionSlug}
              onChange={(e) => setEditionSlug(e.target.value)}
              placeholder="ban-tieng-viet"
            />
            <Input
              aria-label="Ngôn ngữ phiên bản"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            />
            <Input
              aria-label="Tìm nhóm để gán phiên bản"
              value={groupSearch}
              onChange={(e) => setGroupSearch(e.target.value)}
              placeholder="Tìm nhóm dịch…"
            />
            <select
              aria-label="Nhóm dịch"
              className="h-9 rounded-md border bg-background px-2"
              value={group}
              onChange={(e) => setGroup(e.target.value)}
            >
              <option value="">Không gán nhóm</option>
              {groups.data?.data.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <Button
              disabled={busy || !editionTitle || !editionSlug}
              onClick={() =>
                void act("/reader/studio/story/" + s.id + "/edition", {
                  title: editionTitle,
                  slug: editionSlug,
                  language,
                  groupId: group || null,
                  type: group ? "fan_translation" : "original",
                })
              }
            >
              Thêm phiên bản
            </Button>
            <Input
              aria-label="Tìm biên tập viên"
              value={peopleSearch}
              onChange={(e) => setPeopleSearch(e.target.value)}
              placeholder="Tìm thành viên…"
            />
            <select
              aria-label="Biên tập viên"
              className="h-9 rounded-md border bg-background px-2"
              value={person}
              onChange={(e) => setPerson(e.target.value)}
            >
              <option value="">Chọn thành viên</option>
              {people.data?.data.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Vai trò biên tập"
              className="h-9 rounded-md border bg-background px-2"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="editor">Biên tập</option>
              <option value="reviewer">Duyệt</option>
            </select>
            <Input
              aria-label="Ngôn ngữ được cấp quyền"
              value={grantLanguage}
              onChange={(e) => setGrantLanguage(e.target.value)}
            />
            <div className="flex gap-2">
              {[false, true].map((remove) => (
                <Button
                  key={String(remove)}
                  variant="outline"
                  disabled={busy || !person}
                  onClick={() =>
                    void act(
                      "/reader/studio/story/" + s.id + "/editor",
                      { userId: person, role, language: grantLanguage, remove },
                      "PUT"
                    )
                  }
                >
                  {remove ? "Thu hồi quyền" : "Cấp quyền"}
                </Button>
              ))}
            </div>
            {group && (
              <Button
                variant="outline"
                disabled={busy}
                onClick={() =>
                  void act(
                    "/reader/studio/story/" + s.id + "/editor",
                    {
                      groupId: group,
                      role,
                      language: grantLanguage,
                      remove: false,
                    },
                    "PUT"
                  )
                }
              >
                Cấp quyền ngôn ngữ cho nhóm
              </Button>
            )}
            <ReaderState
              loading={editors.isLoading}
              error={editors.isError}
              retry={() => void editors.refetch()}
            />
            {editors.data?.data.map((grant) => (
              <div
                key={grant.id}
                className="flex flex-wrap items-center gap-2 rounded border p-2"
              >
                <span>
                  {grant.name} · {grant.language} · {grant.role}
                </span>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() =>
                    void act(
                      "/reader/studio/story/" + s.id + "/editor",
                      {
                        ...(grant.userId
                          ? { userId: grant.userId }
                          : { groupId: grant.groupId }),
                        role: grant.role,
                        language: grant.language,
                        remove: true,
                      },
                      "PUT"
                    )
                  }
                >
                  Thu hồi
                </Button>
              </div>
            ))}
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={editorPage === 1}
                onClick={() => setEditorPage((p) => p - 1)}
              >
                Trang quyền trước
              </Button>
              <Button
                variant="outline"
                disabled={(editors.data?.data.length ?? 0) < 100}
                onClick={() => setEditorPage((p) => p + 1)}
              >
                Trang quyền sau
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader>
          <CardTitle>Chương và tập</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <select
            aria-label="Phiên bản đang biên tập"
            className="h-9 rounded-md border bg-background px-2"
            value={selected}
            onChange={(e) => {
              setSelected(e.target.value)
              setChapterPage(1)
            }}
          >
            <option value="">Chọn phiên bản</option>
            {data.editions.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title} · {e.languageCode}
              </option>
            ))}
          </select>
          {selected && (
            <>
              {owner && data.editions.find((e) => e.id === selected) && (
                <EditionMetadata
                  key={selected + ":" + s.version}
                  edition={data.editions.find((e) => e.id === selected)!}
                  groups={groups.data?.data ?? []}
                  busy={busy}
                  save={(body) =>
                    void act(
                      "/reader/studio/edition/" + selected,
                      { version: s.version, ...(body as object) },
                      "PATCH"
                    )
                  }
                />
              )}
              {owner &&
                volumes.data?.data.map((v) => (
                  <VolumeMetadata
                    key={v.id + ":" + s.version}
                    volume={v}
                    busy={busy}
                    save={(body) =>
                      void act(
                        "/reader/studio/volume/" + v.id,
                        { version: s.version, ...(body as object) },
                        "PATCH"
                      )
                    }
                  />
                ))}
              <ReaderState
                loading={chapters.isLoading}
                error={chapters.isError}
                retry={() => void chapters.refetch()}
              />
              {chapters.data?.data.map((c) => (
                <Link
                  key={c.id}
                  href={"/studio/chapter/" + c.id}
                  className="block rounded border p-3"
                >
                  Chương {c.number} · {c.title} · {c.status}
                  {c.reviewRequested ? " · chờ duyệt" : ""}
                </Link>
              ))}
              <div className="flex gap-2">
                <Button
                  disabled={chapterPage === 1}
                  variant="outline"
                  onClick={() => setChapterPage((p) => p - 1)}
                >
                  Trang trước
                </Button>
                <Button
                  disabled={!chapters.data?.hasMore}
                  variant="outline"
                  onClick={() => setChapterPage((p) => p + 1)}
                >
                  Trang sau
                </Button>
              </div>
              {owner && (
                <div className="flex flex-wrap gap-2">
                  <Input
                    aria-label="Số tập"
                    placeholder="Số tập"
                    value={volume}
                    onChange={(e) => setVolume(e.target.value)}
                  />
                  <Input
                    aria-label="Tên tập"
                    value={volumeTitle}
                    onChange={(e) => setVolumeTitle(e.target.value)}
                    placeholder="Tên tập"
                  />
                  <Button
                    disabled={busy || !volume}
                    onClick={() =>
                      void act(
                        "/reader/studio/edition/" + selected + "/volume",
                        {
                          number: volume,
                          sortOrder: Number(volume),
                          title: volumeTitle,
                        }
                      )
                    }
                  >
                    Thêm tập
                  </Button>
                </div>
              )}
              <h3 className="font-semibold">Chương mới</h3>
              <ReaderState
                loading={volumes.isLoading}
                error={volumes.isError}
                retry={() => void volumes.refetch()}
              />
              <select
                aria-label="Tập của chương"
                className="h-9 rounded-md border bg-background px-2"
                value={selectedVolume}
                onChange={(e) => setSelectedVolume(e.target.value)}
              >
                <option value="">Chương không thuộc tập</option>
                {volumes.data?.data.map((v) => (
                  <option key={v.id} value={v.id}>
                    Tập {v.number} · {v.title}
                  </option>
                ))}
              </select>
              <Input
                aria-label="Số chương"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                placeholder="Số chương"
              />
              <Input
                aria-label="Tên chương"
                value={chapterTitle}
                onChange={(e) => setChapterTitle(e.target.value)}
                placeholder="Tên chương"
              />
              <select
                aria-label="Định dạng chương"
                className="h-9 rounded-md border bg-background px-2"
                value={contentType}
                onChange={(e) =>
                  setContentType(e.target.value as typeof contentType)
                }
              >
                <option value="text">Văn bản</option>
                <option value="images">Ảnh</option>
                <option value="mixed">Văn bản và ảnh</option>
              </select>
              {contentType !== "images" && (
                <Textarea
                  aria-label="Nội dung chương"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Văn bản chương gốc, đoạn cách nhau một dòng trống…"
                  rows={12}
                />
              )}
              <Input
                aria-label="Nguồn dịch/chú thích"
                value={sourceNote}
                onChange={(e) => setSourceNote(e.target.value)}
                placeholder="Nhóm dịch, nguồn và chú thích…"
              />
              {contentType !== "text" && (
                <UploadPages
                  pages={pages}
                  onChange={setPages}
                  onBusy={setUploading}
                />
              )}
              <Button
                disabled={busy || uploading || !number}
                onClick={() =>
                  void act("/reader/studio/edition/" + selected + "/chapter", {
                    number,
                    sortOrder: Math.round(Number(number) * 100),
                    slug: "chapter-" + number.replaceAll(".", "-"),
                    title: chapterTitle,
                    contentType,
                    text,
                    pages,
                    sourceNote,
                    volumeId: selectedVolume || null,
                  })
                }
              >
                Lưu chương nháp
              </Button>
            </>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Nhân vật và thuật ngữ</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <select
            aria-label="Loại tham chiếu"
            className="h-9 rounded-md border bg-background px-2"
            value={referenceKind}
            onChange={(e) => setReferenceKind(e.target.value)}
          >
            <option value="character">Nhân vật</option>
            <option value="glossary">Thuật ngữ</option>
          </select>
          <Input
            aria-label="Tên tham chiếu"
            value={referenceName}
            onChange={(e) => setReferenceName(e.target.value)}
          />
          <Textarea
            aria-label="Mô tả tham chiếu"
            value={referenceText}
            onChange={(e) => setReferenceText(e.target.value)}
          />
          <Button
            disabled={busy || !referenceName}
            onClick={() =>
              void act("/reader/studio/story/" + s.id + "/reference", {
                kind: referenceKind,
                name: referenceName,
                description: referenceText,
                language:
                  data.editions.find((e) => e.id === selected)?.languageCode ??
                  "vi",
              })
            }
          >
            Thêm
          </Button>
        </CardContent>
      </Card>
    </section>
  )
}
export function ReaderStudioChapter({ id }: { id: string }) {
  const q = useReaderQuery<{ data: ChapterData }>(
    "/reader/studio/chapter/" + id,
    {},
    true,
    true
  )
  return (
    <>
      <ReaderState
        loading={q.isLoading}
        error={q.isError}
        retry={() => void q.refetch()}
      />
      {q.data && (
        <ChapterDesk key={q.data.data.chapter.version} data={q.data.data} />
      )}
    </>
  )
}
function ChapterDesk({ data }: { data: ChapterData }) {
  const c = data.chapter,
    [uploading, setUploading] = useState(false),
    [text, setText] = useState(data.content?.text ?? ""),
    [title, setTitle] = useState(c.title),
    [pages, setPages] = useState<EditorPage[]>(
      data.pages.map((p) => ({
        assetId: p.assetId,
        width: p.width,
        height: p.height,
        alt: p.alt ?? "",
      }))
    ),
    [busy, setBusy] = useState(false),
    [schedule, setSchedule] = useState(""),
    [error, setError] = useState<string | null>(null),
    [revisionPage, setRevisionPage] = useState(1),
    history = useReaderQuery<{
      data: { id: string; version: number; status: string; createdAt: string }[]
    }>(
      "/reader/studio/chapter/" + c.id + "/revision",
      { page: revisionPage },
      true,
      true
    )
  useReaderUnsaved(
    !busy &&
      (text !== (data.content?.text ?? "") ||
        title !== c.title ||
        JSON.stringify(pages) !==
          JSON.stringify(
            data.pages.map((p) => ({
              assetId: p.assetId,
              width: p.width,
              height: p.height,
              alt: p.alt ?? "",
            }))
          ))
  )
  async function act(body: unknown, update = false) {
    setBusy(true)
    setError(null)
    try {
      await readerMutation(
        "/reader/studio/chapter/" + c.id + (update ? "" : "/publish"),
        { version: c.version, ...(body as object) },
        update ? "PATCH" : "POST"
      )
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Không lưu được chương. Tải lại nếu có xung đột version."
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold">
        Chương {c.number}: {c.title}
      </h1>
      <p>
        {c.status} · version {c.version}
      </p>
      <Input
        aria-label="Tiêu đề chương"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      {c.contentType !== "images" && (
        <Textarea
          aria-label="Nội dung chương"
          rows={20}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      )}
      {c.contentType !== "text" && (
        <UploadPages pages={pages} onChange={setPages} onBusy={setUploading} />
      )}
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={busy}
          onClick={() => {
            if (!uploading) void act({ title, text, pages }, true)
          }}
        >
          Lưu bản nháp
        </Button>
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => void act({ action: "submit" })}
        >
          Gửi duyệt
        </Button>
        <Button
          variant="outline"
          disabled={busy || !data.permissions?.review}
          onClick={() => void act({ action: "publish" })}
        >
          Duyệt và xuất bản
        </Button>
        <Button
          variant="outline"
          disabled={busy || !data.permissions?.review}
          onClick={() => void act({ action: "hide" })}
        >
          Ẩn chương
        </Button>
        <Button
          variant="outline"
          disabled={busy || !data.permissions?.review}
          onClick={() => {
            if (window.confirm("Gỡ chương này?")) void act({ action: "remove" })
          }}
        >
          Gỡ chương
        </Button>
      </div>
      <div className="flex gap-2">
        <Input
          aria-label="Ngày giờ xuất bản"
          type="datetime-local"
          value={schedule}
          onChange={(e) => setSchedule(e.target.value)}
        />
        <Button
          disabled={busy || !schedule || !data.permissions?.review}
          variant="outline"
          onClick={() =>
            void act({
              action: "schedule",
              availableAt: new Date(schedule).toISOString(),
            })
          }
        >
          Lên lịch
        </Button>
      </div>
      <h2 className="text-xl font-semibold">Revision</h2>
      {history.data?.data.map((r) => (
        <div
          key={r.id}
          className="flex flex-wrap items-center gap-3 rounded border p-3"
        >
          <span>
            v{r.version} · {r.status} · {new Date(r.createdAt).toLocaleString()}
          </span>
          <Button
            disabled={busy || !data.permissions?.review}
            variant="outline"
            onClick={() => {
              if (window.confirm("Khôi phục revision này thành bản nháp mới?"))
                void act({ action: "restore", revision: r.version })
            }}
          >
            Khôi phục
          </Button>
        </div>
      ))}
      <div className="flex gap-2">
        <Button
          disabled={revisionPage === 1}
          variant="outline"
          onClick={() => setRevisionPage((p) => p - 1)}
        >
          Trang trước
        </Button>
        <Button
          disabled={(history.data?.data.length ?? 0) < 50}
          variant="outline"
          onClick={() => setRevisionPage((p) => p + 1)}
        >
          Trang sau
        </Button>
      </div>
    </section>
  )
}
