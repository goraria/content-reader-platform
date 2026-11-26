"use client"
import { useEffect } from "react"
export function useReaderUnsaved(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return
    function unload(e: BeforeUnloadEvent) {
      e.preventDefault()
      e.returnValue = ""
    }
    function navigate(e: MouseEvent) {
      const link = (e.target as Element | null)?.closest(
        "a[href]"
      ) as HTMLAnchorElement | null
      if (
        !link ||
        e.defaultPrevented ||
        link.target === "_blank" ||
        link.hasAttribute("download") ||
        e.ctrlKey ||
        e.metaKey
      )
        return
      const next = new URL(link.href, location.href)
      if (
        next.pathname === location.pathname &&
        next.search === location.search
      )
        return
      if (!window.confirm("Có thay đổi chưa lưu. Bạn có muốn rời trang?")) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    window.addEventListener("beforeunload", unload)
    document.addEventListener("click", navigate, true)
    return () => {
      window.removeEventListener("beforeunload", unload)
      document.removeEventListener("click", navigate, true)
    }
  }, [dirty])
}
