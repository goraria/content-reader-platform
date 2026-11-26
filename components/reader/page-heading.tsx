import type { ReactNode } from "react"
import Link from "next/link"
import { ArrowRight } from "@gorth-com/primitive/cores/lucide"
import { Button } from "@gorth-com/primitive/custom/button"

export function PageHeading({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-2">
        <span className="h-1 w-9 rounded-full bg-primary" />
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {action}
    </div>
  )
}

export function SectionHeading({
  title,
  href,
}: {
  title: string
  href: string
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      <Button
        variant="ghost"
        nativeButton={false}
        render={<Link href={href} />}
      >
        Xem tất cả
        <ArrowRight />
      </Button>
    </div>
  )
}
