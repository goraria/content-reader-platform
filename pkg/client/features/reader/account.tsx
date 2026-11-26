"use client"

import Link from "next/link"
import { useState } from "react"
import { Button } from "@gorth/primitive/custom/button"
import { Badge } from "@gorth/primitive/custom/badge"
import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "@gorth/primitive/custom/avatar"
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@gorth/primitive/custom/tabs"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@gorth/primitive/default/card"
import {
  Bell,
  BookOpen,
  LogIn,
  Settings,
  TriangleAlert,
} from "@gorth/primitive/cores/lucide"
import { useAuth } from "@/hooks/use-auth"
import { useUser } from "@/hooks/use-user"
import { useReaderLibrary } from "@/hooks/use-reader-library"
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
                disabled={auth.loading}
                onClick={() => auth.login(safeCallback)}
              >
                <LogIn />
                Đăng nhập với Gorth
              </Button>
              <Button
                variant="outline"
                disabled={auth.loading}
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
          <Avatar className="size-24 border-4 border-background">
            <AvatarImage src={profile?.image ?? ""} />
            <AvatarFallback>
              {profile?.name?.slice(0, 2) ?? "GR"}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-1 flex-col gap-2">
            <h2 className="text-2xl font-bold">{profile?.name}</h2>
            <p className="text-muted-foreground">
              @{profile?.username ?? "reader"}
            </p>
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
  const [read, setRead] = useState<string[]>([])
  const notices = [
    "Chào mừng đến với Gorth Reader",
    "Khám phá chế độ đọc một trang và hai trang",
    "Thư viện trên thiết bị đã sẵn sàng",
    "Lọc truyện theo thể loại yêu thích",
  ]
  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        title="Thông báo"
        action={
          <Button
            variant="outline"
            disabled={read.length === notices.length}
            onClick={() => setRead(notices)}
          >
            Đánh dấu đã đọc
          </Button>
        }
      />
      <Tabs defaultValue="system">
        <TabsList>
          <TabsTrigger value="chapters">Truyện theo dõi</TabsTrigger>
          <TabsTrigger value="system">Hệ thống</TabsTrigger>
        </TabsList>
        <TabsContent value="chapters">
          <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed p-16 text-center">
            <Bell className="size-10 text-muted-foreground" />
            <h2 className="font-semibold">Chưa có thông báo chương mới</h2>
            <p className="text-sm text-muted-foreground">
              Thông báo theo dõi sẽ hoạt động sau khi kết nối dịch vụ thông báo.
            </p>
          </div>
        </TabsContent>
        <TabsContent value="system" className="flex flex-col gap-3">
          {notices.map((notice, index) => (
            <Card key={notice}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">{notice}</CardTitle>
                  {!read.includes(notice) && <Badge>Mới</Badge>}
                </div>
                <CardDescription>09/0{8 - index}/2026</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="mb-3 text-sm text-muted-foreground">
                  Bạn có thể tìm truyện, lưu thư viện và tùy chỉnh giao diện đọc
                  ngay trong ứng dụng.
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={read.includes(notice)}
                  onClick={() => setRead([...read, notice])}
                >
                  {read.includes(notice) ? "Đã đọc" : "Đánh dấu đã đọc"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  )
}
