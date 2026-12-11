"use client"
import { useState } from "react"
import Link from "next/link"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@gorth-com/primitive/custom/tabs"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@gorth-com/primitive/default/alert-dialog"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card"
import { toast } from "@gorth-com/primitive/custom/toast"
import {
  useReaderLibrary,
  libraryCategories,
  type LibraryCategory,
  type ReaderEntry,
} from "@/hooks/use-reader-library"
import { useAuth } from "@/hooks/use-auth"
import { useReaderQuery } from "@/queries/reader"
import type { PublicationData } from "@/utils/reader-types"
import { PublicationCard } from "@/components/reader/publication-card"
import { ReaderState } from "@/components/reader/state"

import { libraryCategoryLabels as categoryLabels } from "@/utils/renderer"

function LibraryItem({
  entry,
  remove,
}: {
  entry: ReaderEntry
  remove: () => void
}) {
  const q = useReaderQuery<{ data: PublicationData }>(
    "/reader/story/" + entry.id,
    {},
    !entry.publication
  )
  const publication = entry.publication ?? q.data?.data.publication
  return (
    <div className="space-y-3 rounded-lg border p-4">
      {publication ? (
        <PublicationCard item={publication} horizontal />
      ) : (
        <p>{q.isError ? "Nội dung không còn khả dụng." : "Đang tải truyện…"}</p>
      )}
      <p className="text-sm text-muted-foreground">
        {categoryLabels[entry.category]} ·{" "}
        {new Date(entry.updatedAt).toLocaleDateString()}
      </p>
      <div className="flex gap-2">
        {entry.chapter && (
          <Link
            href={"/chapter/" + entry.chapter}
            className="rounded-md border px-3 py-2 text-sm"
          >
            Đọc tiếp
          </Link>
        )}
        <Button variant="ghost" onClick={remove}>
          Xóa khỏi danh sách
        </Button>
      </div>
    </div>
  )
}
export function ReaderLibrary({
  history = false,
  browse = false,
  category,
}: {
  history?: boolean
  browse?: boolean
  category?: string
}) {
  const auth = useAuth()
  const [scope, setScope] = useState<string | null>(null)
  const selected = scope ?? (auth.authenticated ? "account" : "device")
  const filter = libraryCategories.find((item) => item === category)
  return (
    <section className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold">
        {history ? "Lịch sử đọc" : browse ? "Thư viện" : "Thư viện của tôi"}
      </h1>
      <Tabs value={selected} onValueChange={setScope}>
        <TabsList>
          <TabsTrigger value="device">Trên thiết bị</TabsTrigger>
          <TabsTrigger value="account">Tài khoản</TabsTrigger>
        </TabsList>
        <TabsContent value="device">
          <LibraryEntries
            key={filter}
            history={history}
            scope="device"
            browse={browse}
            category={filter}
          />
        </TabsContent>
        <TabsContent value="account">
          {auth.authenticated ? (
            <LibraryEntries
              key={filter}
              history={history}
              scope="account"
              browse={browse}
              category={filter}
            />
          ) : (
            <Button
              onClick={() =>
                auth.login(
                  history ? "/history" : browse ? "/library" : "/my-library"
                )
              }
            >
              Đăng nhập để xem thư viện tài khoản
            </Button>
          )}
        </TabsContent>
      </Tabs>
    </section>
  )
}

function LibraryEntries({
  history,
  scope,
  browse,
  category,
}: {
  history: boolean
  scope: "device" | "account"
  browse: boolean
  category?: LibraryCategory
}) {
  const [page, setPage] = useState(1),
    [busy, setBusy] = useState(false),
    [removal, setRemoval] = useState<string | null>(null),
    store = useReaderLibrary(
      history ? "history" : "library",
      page,
      scope,
      category
    )
  const entries = store.entries
  async function action(fn: () => Promise<unknown>) {
    setBusy(true)
    try {
      await fn()
      if (scope === "account") await store.refetch()
    } catch (e) {
      toast.add({
        type: "error",
        description: e instanceof Error ? e.message : "Không lưu được thay đổi",
      })
    } finally {
      setBusy(false)
    }
  }
  return (
    <section
      className={
        browse ? "grid items-start gap-5 lg:grid-cols-3" : "flex flex-col gap-5"
      }
    >
      {browse && (
        <Card className="lg:sticky lg:top-20">
          <CardHeader>
            <CardTitle>
              {category ? categoryLabels[category] : "Danh sách đọc"}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {entries[0] && (
              <LibraryItem
                entry={entries[0]}
                remove={() => setRemoval(entries[0].id)}
              />
            )}
            <Button
              variant="ghost"
              nativeButton={false}
              render={
                <Link
                  href="/library"
                  aria-current={!category ? "page" : undefined}
                />
              }
            >
              Tất cả
            </Button>
            {libraryCategories.map((item) => (
              <Button
                key={item}
                variant={category === item ? "secondary" : "ghost"}
                nativeButton={false}
                render={
                  <Link
                    href={`/library?library=${item}`}
                    aria-current={category === item ? "page" : undefined}
                  />
                }
              >
                {categoryLabels[item]}
              </Button>
            ))}
          </CardContent>
        </Card>
      )}
      <div className="flex min-w-0 flex-col gap-5 lg:col-span-2">
        <p className="text-muted-foreground">
          {scope === "account"
            ? "Dữ liệu theo tài khoản, đồng bộ trên server."
            : "Bạn đang dùng thư viện khách trên trình duyệt này; dữ liệu chưa thuộc tài khoản nào."}
        </p>
        <div className="flex gap-3">
          {scope === "account" && (
            <Button
              disabled={busy}
              variant="outline"
              onClick={() => {
                if (
                  window.confirm(
                    "Nhập dữ liệu khách trên trình duyệt vào tài khoản hiện tại? Dữ liệu trên server được giữ khi trùng."
                  )
                )
                  void action(async () => {
                    const r = await store.importGuest()
                    toast.add({
                      type: "success",
                      description:
                        "Đã nhập " +
                        r.imported +
                        " mục; giữ nguyên " +
                        r.skipped +
                        " mục hiện có.",
                    })
                  })
              }}
            >
              Nhập dữ liệu khách
            </Button>
          )}
          <Button
            disabled={busy}
            variant="outline"
            onClick={() => setRemoval("all")}
          >
            Xóa danh sách
          </Button>
        </div>
        <ReaderState
          loading={store.isLoading}
          error={store.isError}
          retry={() => void store.refetch()}
        />
        <div className="grid gap-4 md:grid-cols-2">
          {entries.map((e) => (
            <LibraryItem key={e.id} entry={e} remove={() => setRemoval(e.id)} />
          ))}
        </div>
        {!store.isLoading && !store.isError && !entries.length && (
          <p>Danh sách đang trống.</p>
        )}
        <div className="flex gap-3">
          <Button
            disabled={page === 1}
            variant="outline"
            onClick={() => setPage((v) => v - 1)}
          >
            Trang trước
          </Button>
          <Button
            disabled={!store.hasMore}
            variant="outline"
            onClick={() => setPage((v) => v + 1)}
          >
            Trang sau
          </Button>
        </div>
      </div>
      <AlertDialog
        open={removal !== null}
        onOpenChange={(open) => {
          if (!open) setRemoval(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {removal === "all" ? "Xóa toàn bộ danh sách?" : "Xóa mục này?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {scope === "account"
                ? "Thay đổi sẽ đồng bộ với tài khoản của bạn."
                : "Thay đổi áp dụng trên thiết bị này."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={busy}
              onClick={() => {
                const id = removal
                if (!id) return
                void action(async () => {
                  if (id === "all") {
                    await store.clear()
                    setPage(1)
                  } else {
                    await store.remove(id)
                    if (entries.length === 1) setPage(Math.max(1, page - 1))
                  }
                })
              }}
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
