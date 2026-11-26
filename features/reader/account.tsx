"use client"

import Link from "next/link"
import { Button } from "@gorth-com/primitive/custom/button"
import { Badge } from "@gorth-com/primitive/custom/badge"
import { NavIdentity } from "@gorth-com/primitive/dashboard/nav-user"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@gorth-com/primitive/default/card"
import {
  BookOpen,
  LogIn,
  Settings,
  TriangleAlert,
} from "@gorth-com/primitive/cores/lucide"
import { useAuth } from "@/hooks/use-auth"
import { useUser } from "@/hooks/use-user"
import { useReaderLibrary } from "@/hooks/use-reader-library"
import { ReaderNotificationList } from "@/features/reader/notifications"
import { PageHeading } from "@/components/reader/page-heading"

export function ReaderLogin({
  callback = "/",
  error = false,
}: {
  callback?: string
  error?: boolean
}) {
  const auth = useAuth()
  const safeCallback =
    callback.startsWith("/") &&
    !callback.startsWith("//") &&
    !callback.includes("\\")
      ? callback
      : "/"
  return (
    <div className="mx-auto grid min-h-[65vh] w-full max-w-5xl items-center gap-8 lg:grid-cols-2">
      <div className="hidden h-full min-h-96 flex-col items-center justify-center gap-6 rounded-xl bg-primary/10 p-10 text-center lg:flex">
        <BookOpen className="size-24 text-primary" />
        <h1 className="font-serif text-4xl font-bold">
          Một thư viện.
          <br />
          Vô vàn câu chuyện.
        </h1>
        <p className="text-muted-foreground">
          Chào mừng bạn đến với Gorth Reader.
        </p>
      </div>
      <Card>
        <CardHeader>
          {error ? (
            <TriangleAlert className="mb-3 size-8 text-destructive" />
          ) : (
            <LogIn className="mb-3 size-8 text-primary" />
          )}
          <CardTitle>
            {error ? "Đăng nhập chưa thành công" : "Đăng nhập Gorth Reader"}
          </CardTitle>
          <CardDescription>
            {error
              ? "Hãy thử lại để tiếp tục vào thư viện của bạn."
              : "Dùng tài khoản Gorth để truy cập hồ sơ và các ứng dụng của bạn."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {auth.authenticated ? (
            <Button nativeButton={false} render={<Link href={safeCallback} />}>
              Tiếp tục
            </Button>
          ) : (
            <>
              <Button
                disabled={auth.loading || auth.signingIn}
                onClick={() => auth.login(safeCallback)}
              >
                <LogIn />
                Đăng nhập với Gorth
              </Button>
              <Button
                variant="outline"
                disabled={auth.loading || auth.signingIn}
                onClick={() => auth.register(safeCallback)}
              >
                Tạo tài khoản
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            nativeButton={false}
            render={<Link href="/" />}
          >
            Về trang chủ
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

export function ReaderProfile() {
  const auth = useAuth()
  const { user } = useUser()
  const library = useReaderLibrary()
  const history = useReaderLibrary("history")
  if (auth.loading)
    return (
      <p role="status" className="p-10 text-center text-muted-foreground">
        Đang tải hồ sơ...
      </p>
    )
  if (!auth.authenticated) return <ReaderLogin callback="/my-profile" />
  const profile = user ?? auth.account
  return (
    <div className="flex flex-col gap-6">
      <PageHeading title="Trang cá nhân" />
      <Card className="overflow-hidden">
        <div className="h-36 bg-linear-to-r from-primary/30 to-primary/5" />
        <CardContent className="flex flex-wrap items-end gap-5">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <NavIdentity
              user={{ name: profile?.name ?? "Reader", avatar: profile?.image }}
              description={`@${profile?.username ?? "reader"}`}
              hover
            />
            <p className="text-sm text-muted-foreground">{profile?.email}</p>
            <Badge className="self-start">Gorth Account</Badge>
          </div>
          <Button
            nativeButton={false}
            render={<Link href="/account" />}
            variant="outline"
          >
            <Settings />
            Quản lý tài khoản
          </Button>
        </CardContent>
      </Card>
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { title: "Truyện đã lưu", value: library.entries.length },
          { title: "Truyện đã đọc", value: history.entries.length },
          {
            title: "Hoàn thành",
            value: library.entries.filter(
              (entry) => entry.category === "completed"
            ).length,
          },
        ].map((item) => (
          <Card key={item.title}>
            <CardHeader>
              <CardDescription>{item.title}</CardDescription>
              <CardTitle className="text-3xl text-primary">
                {item.value}
              </CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
      <Button
        className="self-start"
        nativeButton={false}
        render={<Link href="/my-library" />}
      >
        Mở thư viện
      </Button>
    </div>
  )
}

export function ReaderNotifications() {
  return <ReaderNotificationList />
}
