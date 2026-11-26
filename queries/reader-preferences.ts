"use client"
import { caller } from "@/utils/caller"
export interface ReaderPreference {
  notificationType: string
  channel: string
  enabled: boolean
  mutedUntil: string | null
}
export async function readerNotificationPreferences() {
  return caller<ReaderPreference[]>({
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
    await caller({
      url: "/external/notification/preference",
      baseURL: null,
      method: "PUT",
      body: { type, channel, enabled, mutedUntil: null, metadata: {} },
    })
}
