"use client"
import type { FetcherError } from "@gorth-com/primitive/utils/fetcher";
import { fetcher, useFetcherQuery } from "@/utils/fetcher"
import { useAuth } from "@/hooks/use-auth"
export type ReaderSource = "gorth"
export function useReaderQuery<T>(
  path: string,
  query: Record<string, unknown> = {},
  enabled = true,
  privateData = false
) {
  const auth = useAuth()
  return useFetcherQuery<T, FetcherError, T>({
    url: path,
    method: "GET",
    unwrapData: false,
    query,
    queryKey: ["reader", auth.account?.id, path, query],
    queryOptions: {
      enabled: enabled && !auth.loading && (!privateData || auth.authenticated),
      retry: false,
      staleTime: 5000,
      refetchOnWindowFocus: true,
    },
  })
}
export async function readerMutation<T = unknown>(
  path: string,
  body: unknown = {},
  method: "POST" | "PUT" | "PATCH" | "DELETE" = "POST"
) {
  const result = await fetcher<T>({ url: path, method, body })
  if (typeof window !== "undefined" && !path.startsWith("/internal/reader/upload"))
    window.dispatchEvent(
      new CustomEvent(
        path === "/internal/reader/me/progress"
          ? "reader:progress-changed"
          : "reader:data-changed"
      )
    )
  return result
}
export async function readerRequest<T>(
  path: string,
  query: Record<string, unknown> = {}
) {
  return fetcher<T>({ url: path, query, unwrapData: false })
}
export async function uploadReaderFile(
  file: File,
  bucket: string,
  signal: AbortSignal,
  onProgress: (v: number) => void
) {
  const session = await fetcher<{
    asset: { id: string }
    upload: { id: string; url: string; headers: Record<string, string> }
  }>({
    url: "/internal/reader/upload",
    method: "POST",
    body: {
      bucket,
      filename: file.name,
      contentType: file.type,
      size: file.size,
    },
  })
  try {
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open("PUT", session.upload.url)
      xhr.timeout = 180000
      for (const [k, v] of Object.entries(session.upload.headers))
        xhr.setRequestHeader(k, v)
      const abort = () => xhr.abort(),
        cleanup = () => signal.removeEventListener("abort", abort)
      signal.addEventListener("abort", abort, { once: true })
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable)
          onProgress(Math.round((e.loaded / e.total) * 100))
      }
      xhr.onload = () => {
        cleanup()
        if (xhr.status >= 200 && xhr.status < 300) resolve()
        else reject(new Error("upload_failed"))
      }
      xhr.onerror = () => {
        cleanup()
        reject(new Error("upload_failed"))
      }
      xhr.ontimeout = () => {
        cleanup()
        reject(new Error("upload_timeout"))
      }
      xhr.onabort = () => {
        cleanup()
        reject(new Error("upload_cancelled"))
      }
      if (signal.aborted) {
        cleanup()
        reject(new Error("upload_cancelled"))
        return
      }
      xhr.send(file)
    })
    await readerMutation("/internal/reader/upload/" + session.upload.id + "/complete")
    return session.asset.id
  } catch (e) {
    await readerMutation(
      "/internal/reader/upload/" + session.upload.id + "/abort"
    ).catch(() => undefined)
    throw e
  }
}
