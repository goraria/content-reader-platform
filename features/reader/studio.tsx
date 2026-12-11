"use client"
import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@gorth-com/primitive/custom/button"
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
} from "@/components/form/publication-metadata"
import { UploadPages } from "@/components/reader/upload-pages"
import { useReaderQuery, readerMutation } from "@/queries/reader"
import {
  ChapterCreateForm,
  ChapterDraftForm,
  ChapterScheduleForm,
} from "@/components/form/studio-chapter"
import {
  StoryDraftForm,
  StoryMetadataForm,
} from "@/components/form/studio-story"
import {
  StudioTextControl,
  StudioWorkflowForm,
} from "@/components/form/studio-workflow"
import { useAuth } from "@/hooks/use-auth"
import { studioEditorRoleOptions, studioReferenceKindOptions } from "@/utils/renderer"
import {
  editionCreateFormSchema,
  editorGrantFormSchema,
  referenceCreateFormSchema,
  volumeCreateFormSchema,
} from "@/schemas/studio-workflow-form"
import {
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
    }>("/reader/studio/story", { page }, true, true)
  if (!auth.authenticated && !auth.loading) return <LoginGate />
  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold">Bàn xuất bản</h1>
      <Card>
        <CardHeader>
          <CardTitle>Tạo bản thảo</CardTitle>
        </CardHeader>
        <CardContent>
          <StoryDraftForm
            onCreate={async (values) => {
              try {
                const row = await readerMutation<{ id: string }>(
                  "/reader/studio/story",
                  values
                )
                router.push("/studio/" + row.id)
              } catch (error) {
                message(error)
              }
            }}
          />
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
    [selected, setSelected] = useState(data.editions[0]?.id ?? ""),
    [chapterPage, setChapterPage] = useState(1),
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
    chapters = useReaderQuery<{ data: Chapter[]; hasMore: boolean }>(
      "/reader/studio/edition/" + selected + "/chapter",
      { page: chapterPage },
      Boolean(selected),
      true
    ),
    [busy, setBusy] = useState(false),
    [group, setGroup] = useState(""),
    [groupSearch, setGroupSearch] = useState(""),
    groups = useReaderQuery<{ data: { id: string; name: string }[] }>(
      "/reader/taxonomy/group",
      { q: groupSearch }
    ),
    [peopleSearch, setPeopleSearch] = useState(""),
    people = useReaderQuery<{ data: { id: string; name: string }[] }>(
      "/reader/studio/collaborator",
      { q: peopleSearch },
      owner,
      true
    )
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
            <StoryMetadataForm
              key={s.id}
              initial={{
                title: s.title,
                description: s.description ?? "",
                rating: s.rating,
                rightsStatus: s.rightsStatus,
                rightsStatement: s.rightsStatement,
                sourceUrl: s.sourceUrl ?? "",
              }}
              pending={busy}
              onSave={(value) =>
                act(
                  "/reader/studio/story/" + s.id,
                  { ...value, version: s.version },
                  "PATCH"
                )
              }
            />
            <div className="flex gap-2">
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
            <StudioTextControl
              id="translation-group-search"
              label="Tìm nhóm để gán phiên bản"
              value={groupSearch}
              onChange={setGroupSearch}
              placeholder="Tìm nhóm dịch…"
              search
            />
            <StudioWorkflowForm
              initial={{ title: "", slug: "", language: "vi", groupId: "" }}
              schema={editionCreateFormSchema}
              pending={busy}
              onFieldChange={(name, value) => {
                if (name === "groupId") setGroup(value)
              }}
              fields={[
                {
                  name: "title",
                  label: "Tên phiên bản",
                  placeholder: "Bản tiếng Việt",
                },
                {
                  name: "slug",
                  label: "Slug phiên bản",
                  placeholder: "ban-tieng-viet",
                },
                { name: "language", label: "Ngôn ngữ phiên bản" },
                {
                  name: "groupId",
                  label: "Nhóm dịch",
                  options: [
                    { value: "", label: "Không gán nhóm" },
                    ...(groups.data?.data ?? []).map((item) => ({
                      value: item.id,
                      label: item.name,
                    })),
                  ],
                },
              ]}
              actions={[
                {
                  id: "create",
                  label: "Thêm phiên bản",
                  isDisabled: ({ title, slug }) => !title || !slug,
                },
              ]}
              onSave={({ title, slug, language, groupId }) =>
                act("/reader/studio/story/" + s.id + "/edition", {
                  title,
                  slug,
                  language,
                  groupId: groupId || null,
                  type: groupId ? "fan_translation" : "original",
                })
              }
            />
            <StudioTextControl
              id="editor-search"
              label="Tìm biên tập viên"
              value={peopleSearch}
              onChange={setPeopleSearch}
              placeholder="Tìm thành viên…"
              search
            />
            <StudioWorkflowForm
              initial={{ userId: "", role: "editor", language: "vi" }}
              schema={editorGrantFormSchema}
              pending={busy}
              fields={[
                {
                  name: "userId",
                  label: "Biên tập viên",
                  options: [
                    { value: "", label: "Chọn thành viên" },
                    ...(people.data?.data ?? []).map((item) => ({
                      value: item.id,
                      label: item.name,
                    })),
                  ],
                },
                {
                  name: "role",
                  label: "Vai trò biên tập",
                  options: studioEditorRoleOptions,
                },
                { name: "language", label: "Ngôn ngữ được cấp quyền" },
              ]}
              actions={[
                {
                  id: "grant",
                  label: "Cấp quyền",
                  isDisabled: ({ userId }) => !userId,
                },
                {
                  id: "remove",
                  label: "Thu hồi quyền",
                  isDisabled: ({ userId }) => !userId,
                },
                ...(group
                  ? [{ id: "group", label: "Cấp quyền ngôn ngữ cho nhóm" }]
                  : []),
              ]}
              onSave={({ userId, role, language }, action) =>
                act(
                  "/reader/studio/story/" + s.id + "/editor",
                  {
                    ...(action === "group" ? { groupId: group } : { userId }),
                    role,
                    language,
                    remove: action === "remove",
                  },
                  "PUT"
                )
              }
            />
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
                <StudioWorkflowForm
                  initial={{ number: "", title: "" }}
                  schema={volumeCreateFormSchema}
                  pending={busy}
                  fields={[
                    { name: "number", label: "Số tập" },
                    { name: "title", label: "Tên tập" },
                  ]}
                  actions={[
                    {
                      id: "create",
                      label: "Thêm tập",
                      isDisabled: ({ number }) => !number,
                    },
                  ]}
                  onSave={({ number, title }) =>
                    act("/reader/studio/edition/" + selected + "/volume", {
                      number,
                      title,
                      sortOrder: Number(number),
                    })
                  }
                />
              )}
              <h3 className="font-semibold">Chương mới</h3>
              <ReaderState
                loading={volumes.isLoading}
                error={volumes.isError}
                retry={() => void volumes.refetch()}
              />
              <ChapterCreateForm
                editionId={selected}
                initialFormat={
                  ["novel", "web_novel", "light_novel"].includes(s.type)
                    ? "text"
                    : "images"
                }
                volumes={volumes.data?.data ?? []}
                pending={busy}
                onSave={({ number, volumeId, ...chapter }) =>
                  act("/reader/studio/edition/" + selected + "/chapter", {
                    ...chapter,
                    number,
                    sortOrder: Math.round(Number(number) * 100),
                    slug: "chapter-" + number.replaceAll(".", "-"),
                    volumeId: volumeId || null,
                  })
                }
              />
            </>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Nhân vật và thuật ngữ</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <StudioWorkflowForm
            initial={{ kind: "character", name: "", description: "" }}
            schema={referenceCreateFormSchema}
            pending={busy}
            fields={[
              {
                name: "kind",
                label: "Loại tham chiếu",
                options: studioReferenceKindOptions,
              },
              { name: "name", label: "Tên tham chiếu" },
              {
                name: "description",
                label: "Mô tả tham chiếu",
                multiline: true,
              },
            ]}
            actions={[
              { id: "create", label: "Thêm", isDisabled: ({ name }) => !name },
            ]}
            onSave={(values) =>
              act("/reader/studio/story/" + s.id + "/reference", {
                ...values,
                language:
                  data.editions.find((edition) => edition.id === selected)
                    ?.languageCode ?? "vi",
              })
            }
          />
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
    [busy, setBusy] = useState(false),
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
      <ChapterDraftForm
        key={c.id}
        data={data}
        pending={busy}
        onSave={(value) => act(value, true)}
      />
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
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
      <ChapterScheduleForm
        key={c.id + "-schedule"}
        disabled={busy || !data.permissions?.review}
        onSchedule={(availableAt) => act({ action: "schedule", availableAt })}
      />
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
