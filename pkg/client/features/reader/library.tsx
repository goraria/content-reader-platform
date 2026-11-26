"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@gorth/primitive/custom/button"
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@gorth/primitive/custom/tabs"
import {
  NativeSelect,
  NativeSelectOption,
} from "@gorth/primitive/default/native-select"
import { Input } from "@gorth/primitive/default/input"
import { Trash2, Download, BookOpen } from "@gorth/primitive/cores/lucide"
import { toast } from "@gorth/primitive/custom/toast"
import { PageHeading } from "@/components/reader/page-heading"
import { PublicationCard } from "@/components/reader/publication-card"
import {
  useReaderLibrary,
  libraryCategories,
  type LibraryCategory,
} from "@/hooks/use-reader-library"
import { categoryLabels } from "@/features/reader/publication"
import { getPublication } from "@/services/reader"
import { readerPath } from "@/lib/reader/navigation"
import { useAuth } from "@/hooks/use-auth"

export function ReaderLibrary({ history = false }: { history?: boolean }) {
  const store = useReaderLibrary(history ? "history" : "library")
  const auth = useAuth()
  const [category, setCategory] = useState("all")
  const [query, setQuery] = useState("")
  const [confirmClear, setConfirmClear] = useState(false)
  const entries = store.entries.filter(
    (entry) =>
      (category === "all" || entry.category === category) &&
      getPublication(entry.id, entry.source)
        ?.title.toLowerCase()
        .includes(query.toLowerCase())
  )
  function exportLibrary() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(store.entries, null, 2)], {
        type: "application/json",
      })
    )
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = `reader-${history ? "history" : "library"}.json`
    anchor.click()
    URL.revokeObjectURL(url)
  }
  const content = (
    <div className="flex flex-col gap-5">
      <p className="rounded-lg bg-muted p-4 text-sm leading-6 text-muted-foreground">
        {history
          ? "Các chương bạn mở sẽ được lưu ở đây."
          : "Lưu truyện từ trang chi tiết để xây dựng thư viện của bạn."}{" "}
        Dữ liệu lưu trên thiết bị này, tối đa 500 mục.
      </p>
      <div className="flex flex-wrap gap-2">
        <Input
          className="min-w-40 flex-1"
          aria-label="Tìm trong thư viện"
          placeholder="Tìm truyện..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {!history && (
          <NativeSelect
            aria-label="Trạng thái đọc"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <NativeSelectOption value="all">Tất cả</NativeSelectOption>
            {libraryCategories.map((value) => (
              <NativeSelectOption key={value} value={value}>
                {categoryLabels[value]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
        <Button
          variant="outline"
          disabled={!store.entries.length}
          onClick={exportLibrary}
        >
          <Download />
          Xuất dữ liệu
        </Button>
        <Button
          variant="outline"
          disabled={!store.entries.length}
          onClick={() => setConfirmClear(true)}
        >
          <Trash2 />
          Xóa tất cả
        </Button>
      </div>
      {confirmClear && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-lg border border-destructive/30 p-4"
        >
          <p className="flex-1 text-sm">
            Xóa toàn bộ {history ? "lịch sử" : "thư viện"} trên thiết bị này?
          </p>
          <Button variant="outline" onClick={() => setConfirmClear(false)}>
            Hủy
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              if (!store.clear()) {
                toast.add({ type: "error", description: "Không thể xóa dữ liệu" })
              }
              setConfirmClear(false)
            }}
          >
            Xác nhận xóa
          </Button>
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        {entries.map((entry) => {
          const item = getPublication(entry.id, entry.source)
          if (!item) return null
          return (
            <div
              key={`${entry.source}-${entry.id}`}
              className="flex flex-col gap-3 rounded-lg border p-4"
            >
              <PublicationCard item={item} source={entry.source} horizontal />
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-auto text-xs text-muted-foreground">
                  {entry.updatedAt.slice(0, 10)} ·{" "}
                  {entry.source === "moetruyen" ? "MoeTruyen" : "Gorth"}
                </span>
                {!history && (
                  <NativeSelect
                    aria-label={`Trạng thái ${item.title}`}
                    value={entry.category}
                    onChange={(event) => {
                      if (
                        !store.save(
                          entry.id,
                          entry.source,
                          event.target.value as LibraryCategory
                        )
                      )
                        toast.add({ type: "error", description: "Không thể lưu" })
                    }}
                  >
                    {libraryCategories.map((value) => (
                      <NativeSelectOption key={value} value={value}>
                        {categoryLabels[value]}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                )}
                {entry.chapter && (
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={
                      <Link
                        href={readerPath(
                          `/chapter/${entry.chapter}`,
                          entry.source
                        )}
                      />
                    }
                  >
                    <BookOpen />
                    Đọc tiếp
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Xóa ${item.title}`}
                  onClick={() => {
                    if (!store.remove(entry.id, entry.source))
                      toast.add({ type: "error", description: "Không thể xóa" })
                  }}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          )
        })}
      </div>
      {!entries.length && (
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <BookOpen className="size-10 text-muted-foreground" />
          <p className="text-muted-foreground">
            Chưa có truyện phù hợp trong {history ? "lịch sử" : "thư viện"}.
          </p>
          <Button nativeButton={false} render={<Link href="/latest" />}>
            Khám phá truyện
          </Button>
        </div>
      )}
    </div>
  )
  return (
    <div className="flex flex-col gap-6">
      <PageHeading title={history ? "Lịch sử đọc" : "Thư viện của tôi"} />
      {history ? (
        content
      ) : (
        <Tabs defaultValue="local">
          <TabsList className="mb-4">
            <TabsTrigger value="local">Trên thiết bị</TabsTrigger>
            <TabsTrigger value="account">Tài khoản</TabsTrigger>
          </TabsList>
          <TabsContent value="local">{content}</TabsContent>
          <TabsContent value="account">
            <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed p-12 text-center">
              <BookOpen className="size-10 text-muted-foreground" />
              <h2 className="font-semibold">Thư viện tài khoản</h2>
              <p className="max-w-lg text-sm text-muted-foreground">
                {auth.authenticated
                  ? "Đồng bộ tài khoản sẽ được kết nối khi API Reader sẵn sàng. Bạn có thể sử dụng thư viện trên thiết bị ngay bây giờ."
                  : "Đăng nhập để sử dụng các chức năng tài khoản."}
              </p>
              {!auth.authenticated && (
                <Button onClick={() => auth.login("/my-library")}>
                  Đăng nhập
                </Button>
              )}
            </div>
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
