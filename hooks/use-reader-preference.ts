"use client"
import { useMemo, useState, useSyncExternalStore } from "react"
import { useAuth } from "@/hooks/use-auth"
import { useReaderQuery, readerMutation } from "@/queries/reader"
import { preferenceInput } from "@/schemas/reader"
import type { z } from "@gorth-com/structure/cores/zod"
export type ReaderPreference = z.infer<typeof preferenceInput>
export const defaultReaderPreference = preferenceInput.parse({ version: 0 })
const key = "gorth.reader.guest-preference.v1"
function subscribe(fn: () => void) {
  window.addEventListener("reader:guest-preference", fn)
  window.addEventListener("storage", fn)
  return () => {
    window.removeEventListener("reader:guest-preference", fn)
    window.removeEventListener("storage", fn)
  }
}
function snapshot() {
  try {
    return localStorage.getItem(key) ?? "{}"
  } catch {
    return "{}"
  }
}
export function useReaderPreference() {
  const auth = useAuth(),
    subject = auth.account?.id ?? null,
    q = useReaderQuery<{ data: ReaderPreference }>(
      "/reader/me/preference",
      {},
      true,
      true
    ),
    guest = useSyncExternalStore(subscribe, snapshot, () => "{}"),
    guestValue = useMemo(() => {
      try {
        return preferenceInput.parse({ ...JSON.parse(guest), version: 0 })
      } catch {
        return defaultReaderPreference
      }
    }, [guest]),
    [draft, setDraft] = useState<{
      subject: string | null
      value: ReaderPreference
    } | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<string | null>(null),
    values =
      (draft?.subject === subject ? draft.value : null) ??
      (auth.authenticated
        ? (q.data?.data ?? defaultReaderPreference)
        : guestValue)
  async function save() {
    setBusy(true)
    setError(null)
    try {
      if (auth.authenticated)
        await readerMutation("/reader/me/preference", values, "PUT")
      else {
        localStorage.setItem(key, JSON.stringify(values))
        window.dispatchEvent(new Event("reader:guest-preference"))
      }
      setDraft(null)
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Không lưu được. Nếu thay đổi trên thiết bị khác, tải lại trước khi lưu."
      )
    } finally {
      setBusy(false)
    }
  }
  return {
    values,
    change: (next: Partial<ReaderPreference>) =>
      setDraft({ subject, value: { ...values, ...next } }),
    save,
    busy,
    error,
    isLoading: auth.authenticated && q.isLoading,
    reload: () => {
      setDraft(null)
      return q.refetch()
    },
  }
}
