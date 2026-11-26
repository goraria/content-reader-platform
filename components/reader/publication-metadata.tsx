"use client"
import { useState } from "react"
import { Button } from "@gorth-com/primitive/custom/button"
import { Input } from "@gorth-com/primitive/default/input"
import type { Edition } from "@/utils/reader-types"
export function EditionMetadata({
  edition,
  groups,
  busy,
  save,
}: {
  edition: Edition
  groups: { id: string; name: string }[]
  busy: boolean
  save: (body: unknown) => void
}) {
  const [title, setTitle] = useState(edition.title ?? ""),
    [slug, setSlug] = useState(edition.slug),
    [language, setLanguage] = useState(edition.languageCode),
    [type, setType] = useState(edition.type),
    [group, setGroup] = useState(edition.groupId ?? "")
  return (
    <form
      className="space-y-3 rounded-lg border p-3"
      onSubmit={(e) => {
        e.preventDefault()
        save({ title, slug, language, type, groupId: group || null })
      }}
    >
      <h3 className="font-semibold">Sửa phiên bản đang chọn</h3>
      <Input
        aria-label="Sửa tên phiên bản"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <Input
        aria-label="Sửa slug phiên bản"
        value={slug}
        onChange={(e) => setSlug(e.target.value)}
      />
      <Input
        aria-label="Sửa ngôn ngữ phiên bản"
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
      />
      <select
        aria-label="Loại phiên bản"
        className="h-9 rounded-md border bg-background px-2"
        value={type}
        onChange={(e) => setType(e.target.value as Edition["type"])}
      >
        {["original", "official", "fan_translation"].map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
      <select
        aria-label="Đổi nhóm phụ trách phiên bản"
        className="h-9 rounded-md border bg-background px-2"
        value={group}
        onChange={(e) => setGroup(e.target.value)}
      >
        <option value="">Không gán nhóm</option>
        {edition.groupId && !groups.some((g) => g.id === edition.groupId) && (
          <option value={edition.groupId}>Nhóm hiện tại</option>
        )}
        {groups.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
      </select>
      <p className="text-sm text-muted-foreground">
        Sửa thông tin phiên bản đưa tác phẩm về nháp để bạn kiểm tra và xuất bản
        lại.
      </p>
      <Button disabled={busy || !title || !slug || !language} type="submit">
        Lưu phiên bản
      </Button>
    </form>
  )
}
export interface ReaderVolume {
  id: string
  title: string
  number: string
  sortOrder: number
}
export function VolumeMetadata({
  volume,
  busy,
  save,
}: {
  volume: ReaderVolume
  busy: boolean
  save: (body: unknown) => void
}) {
  const [title, setTitle] = useState(volume.title ?? ""),
    [number, setNumber] = useState(volume.number),
    [order, setOrder] = useState(String(volume.sortOrder))
  return (
    <form
      className="flex flex-wrap gap-2 rounded border p-3"
      onSubmit={(e) => {
        e.preventDefault()
        save({ title, number, sortOrder: Number(order) })
      }}
    >
      <Input
        aria-label={"Tên tập " + volume.number}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <Input
        aria-label={"Số tập " + volume.number}
        value={number}
        onChange={(e) => setNumber(e.target.value)}
      />
      <Input
        aria-label={"Thứ tự tập " + volume.number}
        type="number"
        min={0}
        max={100000}
        value={order}
        onChange={(e) => setOrder(e.target.value)}
      />
      <Button
        type="submit"
        variant="outline"
        disabled={busy || !number || order === ""}
      >
        Lưu tập {volume.number}
      </Button>
    </form>
  )
}
