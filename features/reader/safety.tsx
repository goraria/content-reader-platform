"use client"
import { useState } from "react"
import { Button } from "@gorth-com/primitive/custom/button"
import { Textarea } from "@gorth-com/primitive/default/textarea"
import { useReaderQuery } from "@/queries/reader"
import {
  createReaderAppeal,
  reviewReaderReport,
  decideReaderAppeal,
  enforceReaderContent,
  moderateReaderComment,
  resolveReaderCommentReport,
} from "@/queries/reader-safety"
import { ReaderState } from "@/components/reader/state"
import { toast } from "@gorth-com/primitive/custom/toast"
interface Report {
  id: string
  resourceId: string
  resourceType: string
  reason: string
  details: string | null
  status: string
}
interface Enforcement {
  id: string
  resourceId: string
  resourceType: string
  reason: string
  type: string
  revokedAt: string | null
}
export function ReaderSafety() {
  const [offset, setOffset] = useState(0),
    [reason, setReason] = useState(""),
    [busy, setBusy] = useState(false),
    mine = useReaderQuery<{ data: Enforcement[] }>(
      "/insight/enforcement/me",
      { offset, limit: 20 },
      true,
      true
    ),
    reports = useReaderQuery<{ data: Report[] }>(
      "/insight/moderation/report",
      { offset, limit: 20 },
      true,
      true
    ),
    appeals = useReaderQuery<{
      data: { id: string; reason: string; status: string }[]
    }>("/insight/appeal", { offset, limit: 20 }, reports.isSuccess, true),
    commentReports = useReaderQuery<
      {
        id: string
        targetType: string
        targetId: string
        reason: string
        status: string
      }[]
    >("/resource/report", { offset, limit: 20 }, reports.isSuccess, true)
  async function act(operation: () => Promise<unknown>) {
    if (!reason.trim()) return
    setBusy(true)
    try {
      await operation()
      await Promise.all([
        mine.refetch(),
        reports.refetch(),
        appeals.refetch(),
        commentReports.refetch(),
      ])
      toast.add({ type: "success", description: "Đã gửi" })
    } catch (e) {
      toast.add({
        type: "error",
        description: e instanceof Error ? e.message : "Không cập nhật được",
      })
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold">
        Quyền nội dung, kiểm duyệt và khiếu nại
      </h1>
      <Textarea
        aria-label="Lý do quyết định hoặc khiếu nại"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Mô tả quyền nội dung, chứng cứ hoặc lý do khiếu nại…"
      />
      <h2 className="text-xl font-semibold">
        Quyết định liên quan đến tài khoản và tác phẩm của tôi
      </h2>
      <ReaderState
        loading={mine.isLoading}
        error={mine.isError}
        retry={() => void mine.refetch()}
      />
      {mine.data?.data.map((e) => (
        <article key={e.id} className="space-y-2 rounded-lg border p-4">
          <p>
            {e.type} · {e.reason}
          </p>
          <Button
            variant="outline"
            disabled={busy || !reason.trim() || Boolean(e.revokedAt)}
            onClick={() => void act(() => createReaderAppeal(e.id, reason))}
          >
            Gửi khiếu nại
          </Button>
        </article>
      ))}
      {mine.data?.data.length === 0 && (
        <p>Không có quyết định trong trang này.</p>
      )}
      <h2 className="text-xl font-semibold">Hàng đợi dành cho moderator</h2>
      {reports.isError && (
        <p className="text-sm text-muted-foreground">
          Hàng đợi chỉ dành cho moderator được cấp quyền trong Insight.
        </p>
      )}
      {reports.data?.data.map((r) => (
        <article key={r.id} className="space-y-2 rounded-lg border p-4">
          <p>
            {r.resourceType} · {r.reason} · {r.status}
          </p>
          <p className="whitespace-pre-wrap">{r.details}</p>
          <div className="flex flex-wrap gap-2">
            {["resolved", "dismissed", "reviewing"].map((status) => (
              <Button
                key={status}
                variant="outline"
                disabled={busy || !reason.trim()}
                onClick={() =>
                  void act(() =>
                    reviewReaderReport(
                      r.id,
                      status as "reviewing" | "resolved" | "dismissed",
                      reason
                    )
                  )
                }
              >
                {status}
              </Button>
            ))}
            <Button
              disabled={busy || !reason.trim()}
              variant="outline"
              onClick={() => {
                if (
                  window.confirm(
                    "Gỡ nội dung khỏi Reader bằng quyết định kiểm duyệt?"
                  )
                )
                  void act(() =>
                    enforceReaderContent(r.resourceType, r.resourceId, reason)
                  )
              }}
            >
              Gỡ nội dung
            </Button>
          </div>
        </article>
      ))}
      {appeals.data?.data.map((a) => (
        <article key={a.id} className="space-y-2 rounded-lg border p-4">
          <p>
            Khiếu nại: {a.reason} · {a.status}
          </p>
          {[true, false].map((accepted) => (
            <Button
              key={String(accepted)}
              disabled={busy || !reason.trim() || a.status !== "pending"}
              variant="outline"
              onClick={() =>
                void act(() => decideReaderAppeal(a.id, accepted, reason))
              }
            >
              {accepted ? "Chấp nhận và thu hồi quyết định" : "Từ chối"}
            </Button>
          ))}
        </article>
      ))}
      {commentReports.data?.map((r) => (
        <article key={r.id} className="space-y-2 rounded-lg border p-4">
          <p>
            Báo cáo {r.targetType} · {r.reason} · {r.status}
          </p>
          {r.targetType === "comment" && (
            <Button
              disabled={busy || reason.trim().length < 5}
              variant="outline"
              onClick={() =>
                void act(() => moderateReaderComment(r.targetId, true, reason))
              }
            >
              Ẩn bình luận và xử lý báo cáo
            </Button>
          )}
          <Button
            disabled={busy || !reason.trim()}
            variant="outline"
            onClick={() =>
              void act(() => resolveReaderCommentReport(r.id, reason))
            }
          >
            Đánh dấu đã xử lý
          </Button>
        </article>
      ))}
      <div className="flex gap-2">
        <Button
          variant="outline"
          disabled={!offset}
          onClick={() => setOffset((v) => Math.max(0, v - 20))}
        >
          Trang trước
        </Button>
        <Button
          variant="outline"
          disabled={!mine.data?.data.length && !reports.data?.data.length}
          onClick={() => setOffset((v) => v + 20)}
        >
          Trang sau
        </Button>
      </div>
    </section>
  )
}
