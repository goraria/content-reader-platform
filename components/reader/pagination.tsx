import Link from "next/link"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  ChevronLeft,
  ChevronRight,
  Ellipsis,
} from "@gorth-com/primitive/cores/lucide"
import { readerPageHref } from "@/utils/reader-navigation"
import type { ReaderSearchParams } from "@/utils/reader-types"

export function ReaderPagination({
  page,
  totalPages,
  total,
  path,
  params = {},
}: {
  page: number
  totalPages: number
  total: number
  path: string
  params?: ReaderSearchParams
}) {
  const first = total ? (page - 1) * 24 + 1 : 0
  const last = Math.min(page * 24, total)
  const pages: (number | "ellipsis-start" | "ellipsis-end")[] = []

  if (totalPages <= 7) {
    for (let value = 1; value <= totalPages; value += 1) pages.push(value)
  } else if (page <= 4) {
    pages.push(1, 2, 3, 4, 5, "ellipsis-end", totalPages)
  } else if (page >= totalPages - 3) {
    pages.push(
      1,
      "ellipsis-start",
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages
    )
  } else {
    pages.push(
      1,
      "ellipsis-start",
      page - 1,
      page,
      page + 1,
      "ellipsis-end",
      totalPages
    )
  }

  return (
    <div className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-sm text-muted-foreground">
        Showing <strong className="text-primary">{first}</strong> to{" "}
        <strong className="text-primary">{last}</strong> of{" "}
        <strong className="text-primary">{total}</strong> stories
      </p>
      <nav aria-label="Pagination" className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          disabled={page <= 1}
          nativeButton={false}
          render={
            <Link href={readerPageHref(path, params, Math.max(1, page - 1))} />
          }
          aria-label="Previous page"
        >
          <ChevronLeft />
        </Button>
        {pages.map((value) =>
          typeof value === "number" ? (
            <Button
              key={value}
              variant={value === page ? "default" : "outline"}
              size="icon"
              nativeButton={false}
              render={<Link href={readerPageHref(path, params, value)} />}
              aria-label={`Go to page ${value}`}
              aria-current={value === page ? "page" : undefined}
            >
              {value}
            </Button>
          ) : (
            <Button
              key={value}
              type="button"
              variant="outline"
              size="icon"
              className="text-muted-foreground disabled:opacity-100"
              disabled
              tabIndex={-1}
              aria-hidden="true"
            >
              <Ellipsis className="size-4" />
            </Button>
          )
        )}
        <Button
          variant="outline"
          size="icon"
          disabled={page >= totalPages}
          nativeButton={false}
          render={
            <Link
              href={readerPageHref(
                path,
                params,
                Math.min(totalPages, page + 1)
              )}
            />
          }
          aria-label="Next page"
        >
          <ChevronRight />
        </Button>
      </nav>
    </div>
  )
}
