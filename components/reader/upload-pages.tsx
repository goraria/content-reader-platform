"use client"
import { useEffect, useRef, useState } from "react"
import { Input } from "@gorth-com/primitive/default/input"
import { Button } from "@gorth-com/primitive/custom/button"
import { useMediaBucketQuery } from "@/queries/media"
import { uploadReaderFile } from "@/queries/reader"
import { ReaderState } from "@/components/reader/state"
export interface EditorPage {
  assetId: string
  width: number
  height: number
  alt: string
}
export function UploadPages({
  pages,
  onChange,
  maxFiles = 400,
  onBusy,
}: {
  pages: EditorPage[]
  onChange: (pages: EditorPage[]) => void
  maxFiles?: number
  onBusy?: (busy: boolean) => void
}) {
  const buckets = useMediaBucketQuery(),
    [bucket, setBucket] = useState(""),
    [progress, setProgress] = useState<number | null>(null),
    [error, setError] = useState<string | null>(null),
    controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [])
  async function upload(files: FileList) {
    if (!bucket || !files.length) return
    const abort = new AbortController()
    controller.current = abort
    setError(null)
    setProgress(0)
    onBusy?.(true)
    let next = [...pages]
    try {
      if (next.length + files.length > maxFiles)
        throw new Error(`Tối đa ${maxFiles} ảnh mỗi lần lưu.`)
      for (const file of files) {
        if (
          !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
          file.size > 20 * 1024 * 1024
        )
          throw new Error("Chỉ nhận PNG/JPEG/WebP tối đa 20MB.")
        const image = await createImageBitmap(file),
          width = image.width,
          height = image.height
        image.close()
        if (width * height > 40000000)
          throw new Error("Ảnh vượt giới hạn 40 triệu pixel.")
        const assetId = await uploadReaderFile(
          file,
          bucket,
          abort.signal,
          setProgress
        )
        next = [...next, { assetId, width, height, alt: file.name }]
        onChange(next)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không upload được ảnh")
    } finally {
      setProgress(null)
      onBusy?.(false)
    }
  }
  return (
    <section className="space-y-3">
      <p className="font-medium">Trang ảnh theo thứ tự</p>
      <ReaderState
        loading={buckets.isLoading}
        error={buckets.isError}
        retry={() => void buckets.refetch()}
      />
      {buckets.data?.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Chưa có storage được đăng ký cho Reader.
        </p>
      )}
      <select
        aria-label="Storage cho trang ảnh"
        className="h-9 rounded-md border bg-background px-2"
        value={bucket}
        onChange={(e) => setBucket(e.target.value)}
      >
        <option value="">Chọn storage</option>
        {buckets.data?.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
      </select>
      <Input
        aria-label="Upload trang ảnh"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={maxFiles > 1}
        disabled={!bucket || progress !== null}
        onChange={(e) => {
          if (e.target.files) void upload(e.target.files)
          e.target.value = ""
        }}
      />
      {progress !== null && (
        <div className="flex gap-3">
          <span>{progress}%</span>
          <Button variant="outline" onClick={() => controller.current?.abort()}>
            Hủy upload
          </Button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {pages.map((p, i) => (
        <div
          key={p.assetId}
          className="flex flex-wrap items-center gap-2 rounded border p-2"
        >
          <span>
            Trang {i + 1} · {p.width}×{p.height}
          </span>
          <Button
            disabled={i === 0}
            variant="ghost"
            onClick={() => {
              const next = [...pages]
              ;[next[i - 1], next[i]] = [next[i], next[i - 1]]
              onChange(next)
            }}
          >
            Lên
          </Button>
          <Button
            disabled={i === pages.length - 1}
            variant="ghost"
            onClick={() => {
              const next = [...pages]
              ;[next[i + 1], next[i]] = [next[i], next[i + 1]]
              onChange(next)
            }}
          >
            Xuống
          </Button>
          <Button
            variant="ghost"
            onClick={() => onChange(pages.filter((_, j) => j !== i))}
          >
            Bỏ trang
          </Button>
        </div>
      ))}
    </section>
  )
}
