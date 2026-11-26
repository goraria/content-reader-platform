"use client"
import { useState } from "react"
import { Button } from "@gorth-com/primitive/custom/button"
import { Input } from "@gorth-com/primitive/default/input"
import { useReaderQuery, readerMutation } from "@/queries/reader"
import { ReaderState } from "@/components/reader/state"
import { toast } from "@gorth-com/primitive/custom/toast"
export function ReaderStudioGroups() {
  const q = useReaderQuery<{
      data: { id: string; name: string; role: string }[]
    }>("/reader/studio/group", {}, true, true),
    [selected, setSelected] = useState(""),
    [name, setName] = useState(""),
    [slug, setSlug] = useState(""),
    [target, setTarget] = useState(""),
    [role, setRole] = useState("translator"),
    [busy, setBusy] = useState(false),
    [memberPage, setMemberPage] = useState(1),
    people = useReaderQuery<{ data: { id: string; name: string }[] }>(
      "/reader/studio/collaborator",
      {},
      true,
      true
    ),
    members = useReaderQuery<{
      data: { id: string; name: string; role: string }[]
      permissions: { manage: boolean; manageManagers: boolean }
    }>(
      "/reader/studio/group/" + selected + "/member",
      { page: memberPage },
      Boolean(selected),
      true
    )
  async function act(
    path: string,
    body: unknown,
    method: "POST" | "PUT" = "POST"
  ) {
    setBusy(true)
    try {
      await readerMutation(path, body, method)
    } catch (e) {
      toast.add({
        type: "error",
        description: e instanceof Error ? e.message : "Không lưu được",
      })
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Nhóm dịch của tôi</h1>
      <ReaderState
        loading={q.isLoading}
        error={q.isError}
        retry={() => void q.refetch()}
      />
      <Input
        aria-label="Tên nhóm"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Tên nhóm"
      />
      <Input
        aria-label="Slug nhóm"
        value={slug}
        onChange={(e) => setSlug(e.target.value)}
        placeholder="ten-nhom"
      />
      <Button
        disabled={busy || !name || !slug}
        onClick={() => void act("/reader/studio/group", { name, slug })}
      >
        Tạo nhóm
      </Button>
      <select
        aria-label="Chọn nhóm"
        value={selected}
        onChange={(e) => {
          setSelected(e.target.value)
          setMemberPage(1)
        }}
        className="h-9 rounded-md border bg-background px-2"
      >
        <option value="">Chọn nhóm</option>
        {q.data?.data.map((g) => (
          <option value={g.id} key={g.id}>
            {g.name} ({g.role})
          </option>
        ))}
      </select>
      {members.data?.data.map((m) => (
        <div key={m.id} className="flex gap-3 rounded border p-3">
          <span>
            {m.name} · {m.role}
          </span>
          {members.data?.permissions.manage &&
            m.role !== "owner" &&
            (m.role !== "manager" ||
              members.data.permissions.manageManagers) && (
              <Button
                variant="outline"
                disabled={busy}
                onClick={() =>
                  void act(
                    "/reader/studio/group/" + selected + "/member",
                    { userId: m.id, role: "translator", remove: true },
                    "PUT"
                  )
                }
              >
                Xóa thành viên
              </Button>
            )}
        </div>
      ))}
      {selected && (
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={memberPage === 1}
            onClick={() => setMemberPage((p) => p - 1)}
          >
            Trang thành viên trước
          </Button>
          <Button
            variant="outline"
            disabled={(members.data?.data.length ?? 0) < 100}
            onClick={() => setMemberPage((p) => p + 1)}
          >
            Trang thành viên sau
          </Button>
        </div>
      )}
      {selected && members.data?.permissions.manage && (
        <>
          <select
            aria-label="Thêm thành viên"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="h-9 rounded-md border bg-background px-2"
          >
            <option value="">Chọn thành viên</option>
            {people.data?.data.map((p) => (
              <option value={p.id} key={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Vai trò nhóm"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="h-9 rounded-md border bg-background px-2"
          >
            {[
              "translator",
              "reviewer",
              ...(members.data.permissions.manageManagers ? ["manager"] : []),
            ].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
          <Button
            disabled={busy || !target}
            onClick={() =>
              void act(
                "/reader/studio/group/" + selected + "/member",
                { userId: target, role, remove: false },
                "PUT"
              )
            }
          >
            Lưu thành viên
          </Button>
        </>
      )}
    </section>
  )
}
