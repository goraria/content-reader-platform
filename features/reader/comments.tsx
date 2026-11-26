"use client"
import { useState } from "react"
import { Button } from "@gorth-com/primitive/custom/button"
import { Textarea } from "@gorth-com/primitive/default/textarea"
import { NavIdentity } from "@gorth-com/primitive/dashboard/nav-user"
import { toast } from "@gorth-com/primitive/custom/toast"
import { useAuth } from "@/hooks/use-auth"
import { ReaderState } from "@/components/reader/state"
import {
  useResourceCommentsQuery,
  useResourceCommentMutation,
  type ResourceComment,
} from "@/queries/resource-interactions"
import { readerMutation } from "@/queries/reader"
export function ReaderComments({
  resource,
  resourceType,
  compact = false,
}: {
  resource: string
  resourceType: string
  compact?: boolean
}) {
  const auth = useAuth(),
    [offset, setOffset] = useState(0),
    [parent, setParent] = useState<ResourceComment | null>(null),
    [text, setText] = useState(""),
    [busy, setBusy] = useState(false),
    q = useResourceCommentsQuery({
      resourceId: resource,
      resourceType,
      limit: compact ? 8 : 20,
      offset,
      parentId: parent?.id,
    }),
    [mutate] = useResourceCommentMutation()
  async function act(
    action: "create" | "update" | "delete" | "react",
    comment?: ResourceComment
  ) {
    setBusy(true)
    try {
      let body: unknown = {}
      if (action === "create")
        body = { content: text, ...(parent ? { parentId: parent.id } : {}) }
      if (action === "update") {
        const content = window.prompt("Sửa bình luận", comment?.content)
        if (!content) return
        body = { content }
      }
      if (action === "react") body = { type: "like" }
      await mutate({
        resourceId: resource,
        resourceType,
        commentId: comment?.id,
        action,
        body,
      }).unwrap()
      setText("")
      await q.refetch()
    } catch (e) {
      toast.add({
        type: "error",
        description:
          e instanceof Error ? e.message : "Không cập nhật được bình luận",
      })
    } finally {
      setBusy(false)
    }
  }
  if (!auth.authenticated)
    return (
      <p className="text-sm text-muted-foreground">
        Đăng nhập để xem và tham gia bình luận.
      </p>
    )
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">
        Bình luận{parent ? " — trả lời " + parent.author.name : ""}
      </h2>
      {parent && (
        <Button
          variant="outline"
          onClick={() => {
            setParent(null)
            setOffset(0)
          }}
        >
          Về bình luận gốc
        </Button>
      )}
      <Textarea
        aria-label="Bình luận"
        maxLength={10000}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Viết bình luận…"
      />
      <Button
        disabled={busy || !text.trim()}
        onClick={() => void act("create")}
      >
        Gửi
      </Button>
      <ReaderState
        loading={q.isLoading}
        error={q.isError}
        retry={() => void q.refetch()}
      />
      {q.data?.data.map((c) => (
        <article key={c.id} className="space-y-3 rounded-lg border p-4">
          <NavIdentity
            user={{ name: c.author.name, avatar: c.author.image }}
            description={new Date(c.createdAt).toLocaleString()}
          />
          <p className="whitespace-pre-wrap break-words">{c.content}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => void act("react", c)}
            >
              Thích ({c.reactionCount})
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setParent(c)
                setOffset(0)
              }}
            >
              Trả lời ({c.replyCount})
            </Button>
            {c.author.id === auth.account?.id && (
              <>
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={() => void act("update", c)}
                >
                  Sửa
                </Button>
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm("Xóa bình luận này?"))
                      void act("delete", c)
                  }}
                >
                  Xóa
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              onClick={() => {
                const details = window.prompt("Lý do báo cáo bình luận")
                if (details)
                  void readerMutation("/resource/report", {
                    targetType: "comment",
                    targetId: c.id,
                    reason: "content_safety",
                    details,
                  })
                    .then(() =>
                      toast.add({
                        type: "success",
                        description: "Đã gửi báo cáo",
                      })
                    )
                    .catch((error: unknown) =>
                      toast.add({
                        type: "error",
                        description:
                          error instanceof Error
                            ? error.message
                            : "Không gửi được báo cáo",
                      })
                    )
              }}
            >
              Báo cáo
            </Button>
          </div>
        </article>
      ))}
      {q.data?.data.length === 0 && <p>Chưa có bình luận trong trang này.</p>}
      <div className="flex gap-2">
        <Button
          variant="outline"
          disabled={!offset}
          onClick={() => setOffset((v) => Math.max(0, v - (compact ? 8 : 20)))}
        >
          Trang trước
        </Button>
        <Button
          variant="outline"
          disabled={!q.data?.pagination.hasMore}
          onClick={() => setOffset((v) => v + (compact ? 8 : 20))}
        >
          Trang sau
        </Button>
      </div>
    </section>
  )
}
