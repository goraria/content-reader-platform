"use client"
import { Spinner } from "@gorth-com/primitive/pattern/spinner"
import { Button } from "@gorth-com/primitive/custom/button"
export function ReaderState({
  loading,
  error,
  retry,
}: {
  loading?: boolean
  error?: boolean
  retry?: () => void
}) {
  if (loading)
    return (
      <div
        role="status"
        aria-label="Đang tải"
        className="flex min-h-40 items-center justify-center"
      >
        <Spinner variant="infinite" size={28} />
      </div>
    )
  if (error)
    return (
      <div role="alert" className="space-y-2 rounded-lg border p-5">
        <p>Không tải được dữ liệu. Kiểm tra kết nối hoặc thử lại.</p>
        <Button variant="outline" onClick={retry}>
          Thử lại
        </Button>
      </div>
    )
  return null
}
