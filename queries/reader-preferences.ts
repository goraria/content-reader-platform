"use client"
import { fetcher } from "@/utils/fetcher"
export interface ReaderPreference {
  notificationType: string
  channel: string
  enabled: boolean
  mutedUntil: string | null
}
export async function readerNotificationPreferences() {
  return fetcher<ReaderPreference[]>({
    url: "/external/notification/preference",
    baseURL: null,
    cache: "no-store",
  })
}
export async function setReaderNotificationPreference(
  channel: string,
  enabled: boolean
) {
  for (const type of ["*", "reader.chapter"])
    await fetcher({
      url: "/external/notification/preference",
      baseURL: null,
      method: "PUT",
      body: { type, channel, enabled, mutedUntil: null, metadata: {} },
    })
}
