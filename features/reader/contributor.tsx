"use client"
import { NavIdentity } from "@gorth-com/primitive/dashboard/nav-user"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@gorth-com/primitive/default/card"
import { Badge } from "@gorth-com/primitive/custom/badge"
import { ReaderCatalog } from "@/features/reader/catalog"
import { useReaderQuery } from "@/queries/reader"
import { ReaderState } from "@/components/reader/state"
import type { ReaderSearchParams } from "@/utils/reader-types"
export function ReaderContributor({
  identifier,
  group = false,
  params = {},
}: {
  identifier: string
  group?: boolean
  params?: ReaderSearchParams
}) {
  const q = useReaderQuery<{
    data: {
      id: string
      name: string
      slug: string
      description: string
      kind: string
    }
  }>("/reader/contributor/" + encodeURIComponent(identifier))
  return (
    <section className="space-y-5">
      <ReaderState
        loading={q.isLoading}
        error={q.isError}
        retry={() => void q.refetch()}
      />
      {q.data && (
        <>
          <Card>
            <CardHeader className="flex flex-col gap-4">
              <NavIdentity
                user={{ name: q.data.data.name }}
                description={q.data.data.slug}
              />
              <CardTitle>
                <h1 className="text-2xl font-semibold">{q.data.data.name}</h1>
              </CardTitle>
              <Badge variant="secondary" className="w-fit">
                {group ? "Nhóm dịch" : "Tác giả"}
              </Badge>
              {q.data.data.description && (
                <CardDescription>{q.data.data.description}</CardDescription>
              )}
            </CardHeader>
          </Card>
          <ReaderCatalog
            title={group ? "Truyện của nhóm" : "Tác phẩm"}
            path={group ? "/group/" + identifier : "/author/" + identifier}
            params={{
              ...params,
              ...(group
                ? { group: q.data.data.id }
                : { author: q.data.data.id }),
            }}
          />
        </>
      )}
    </section>
  )
}
