"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { AppBrand } from "@/components/app-brand"
import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"
import { Header } from "@gorth-com/primitive/layouts/header"
import { Footer } from "@gorth-com/primitive/layouts/footer"
import { AppSidebar } from "@gorth-com/primitive/dashboard/app-sidebar"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@gorth-com/primitive/custom/sidebar"
import { Button } from "@gorth-com/primitive/custom/button"
import { Input } from "@gorth-com/primitive/default/input"
import { Search, X } from "@gorth-com/primitive/cores/lucide"
import { useAuth } from "@/hooks/use-auth"
import { useUser } from "@/hooks/use-user"
import { appGlobal, mainFooter, mainSidebar, visitor } from "@/utils/constant"
import { useReaderQuery } from "@/queries/reader"
import type { ReaderCatalogData } from "@/utils/reader-types"
import { publicationPath } from "@/utils/reader-navigation"

function ReaderHeader() {
  const auth = useAuth()
  const { user } = useUser()
  const router = useRouter()
  const [searching, setSearching] = useState(false)
  const [query, setQuery] = useState("")
  const search = useReaderQuery<ReaderCatalogData>(
    "/reader/catalog",
    { q: query, limit: 8 },
    query.trim().length >= 2
  )
  const results = search.data?.items ?? []
  return (
    <Header
      mode="navbar"
      user={user ?? visitor}
      auth={auth}
      nav={{
        main: mainSidebar.navDropdown,
        secondary: mainSidebar.navSignal,
        navigation: mainSidebar.navShortcut,
      }}
      bottom={
        <Link href="/" className="flex items-center gap-2 text-lg font-bold">
          <AppBrand />
        </Link>
      }
      left={
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <SidebarTrigger />
          {searching ? (
            <div
              className="relative min-w-0 flex-1"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                  setSearching(false)
              }}
            >
              <form
                className="flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault()
                  router.push(`/advanced-search?q=${encodeURIComponent(query)}`)
                  setSearching(false)
                }}
              >
                <Input
                  autoFocus
                  aria-label="Search stories"
                  placeholder="Search stories and authors..."
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setSearching(false)
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Close search"
                  onClick={() => setSearching(false)}
                >
                  <X />
                </Button>
              </form>
              {query.trim() && (
                <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-lg border bg-popover p-1 shadow-lg">
                  {results.map((item) => (
                    <Link
                      key={item.id}
                      href={publicationPath(item)}
                      onClick={() => setSearching(false)}
                      className="block truncate rounded-md px-3 py-2 text-sm hover:bg-accent"
                    >
                      {item.title}
                    </Link>
                  ))}
                  {!results.length && (
                    <p className="p-3 text-sm text-muted-foreground">
                      No stories found.
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open search"
              onClick={() => setSearching(true)}
            >
              <Search />
            </Button>
          )}
        </div>
      }
    />
  )
}

export function ReaderShell({
  children,
  canvas = false,
}: {
  children: ReactNode
  canvas?: boolean
}) {
  const auth = useAuth()
  const { user } = useUser()
  const pathname = usePathname()
  const activeMenu = mainSidebar.navMain.map((item) => ({
    ...item,
    isActive:
      item.url === "/" ? pathname === "/" : pathname.startsWith(item.url),
  }))
  const data = {
    ...mainSidebar,
    user: user ?? visitor,
    navMain: activeMenu,
  }
  return (
    <SidebarProvider defaultOpen={false}>
      <SidebarInset className="min-w-0">
        <ReaderHeader />
        <main className="container mx-auto min-w-0 flex-1 p-4 md:p-6">
          {children}
        </main>
        <Footer
          mode={canvas ? "dashboard" : "navbar"}
          nav={{ main: mainFooter.navDropdown, secondary: [] }}
          top={
            <Link
              href="/"
              className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground"
            >
              <AppBrand variant="footer" />
              {appGlobal.name}
            </Link>
          }
          middle={
            <p className="max-w-sm text-sm leading-6 text-muted-foreground">
              Find your next story. Read manga, manhwa, manhua, and novels in
              one library.
            </p>
          }
          bottom={
            <div className="flex w-full items-center justify-between gap-2 text-xs sm:text-sm">
              <span>© 2026 {appGlobal.name}</span>
              <Link href="/notification/inbox" className="hover:text-primary">
                Notifications
              </Link>
            </div>
          }
        />
      </SidebarInset>
      <AppSidebar side="right" data={data} auth={auth} />
    </SidebarProvider>
  )
}
