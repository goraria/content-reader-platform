"use client"
import { useEffect, type ReactNode } from "react"
import { useQueryClient } from "@gorth-com/primitive/cores/tanstack/query"
import { useAuth } from "@/hooks/use-auth"
export function ReaderDataProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient(),
    auth = useAuth()
  useEffect(() => {
    for (const key of ["reader", "resource-interaction", "resource-comment"])
      client.removeQueries({ queryKey: [key], type: "inactive" })
  }, [client, auth.account?.id])
  useEffect(() => {
    const refresh = () => {
        for (const key of [
          "reader",
          "resource-interaction",
          "resource-comment",
        ])
          void client
            .cancelQueries({ queryKey: [key] })
            .then(() => client.resetQueries({ queryKey: [key] }))
      },
      progress = () =>
        void client.invalidateQueries({
          predicate: (q) =>
            q.queryKey[0] === "reader" &&
            q.queryKey[2] === "/reader/me/library",
        })
    window.addEventListener("reader:data-changed", refresh)
    window.addEventListener("reader:progress-changed", progress)
    return () => {
      window.removeEventListener("reader:data-changed", refresh)
      window.removeEventListener("reader:progress-changed", progress)
    }
  }, [client])
  return children
}
