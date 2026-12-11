"use client"

import { useEffect, useState } from "react"
import { Switch } from "@gorth-com/primitive/default/switch"
import { Button } from "@gorth-com/primitive/custom/button"
import { useAuth } from "@/hooks/use-auth"
import {
  readerNotificationPreferences,
  setReaderNotificationPreference,
  type ReaderPreference,
} from "@/queries/reader-preferences"
export default function NotificationSetting() {
  const auth = useAuth()
  return auth.authenticated ? (
    <NotificationSettingBody key={auth.account?.id} />
  ) : (
    <p>Đăng nhập để quản lý thông báo.</p>
  )
}
function NotificationSettingBody() {
  const [preferences, setPreferences] = useState<ReaderPreference[] | null>(
      null
    ),
    [error, setError] = useState<string | null>(null),
    [busy, setBusy] = useState(false)
  async function refresh() {
    try {
      setPreferences(await readerNotificationPreferences())
      setError(null)
    } catch {
      setError("Unable to load notification preferences")
    }
  }
  useEffect(() => {
    let stopped = false
    void readerNotificationPreferences()
      .then((result) => {
        if (!stopped) setPreferences(result)
      })
      .catch(() => {
        if (!stopped) setError("Unable to load notification preferences")
      })
    return () => {
      stopped = true
    }
  }, [])
  return (
    <section className="max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">Notification</h1>
      <p className="text-muted-foreground">
        Thông báo chương mới không chứa nội dung truyện. Email và push cần địa
        chỉ đã xác minh và nhà cung cấp được cấu hình trong Notify.
      </p>
      {error ? <p role="alert">{error}</p> : null}
      <Button variant="outline" onClick={() => void refresh()}>
        Reload
      </Button>
      {["in_app", "email", "push", "web_push"].map((channel) => (
        <label
          key={channel}
          className="flex items-center justify-between gap-4 rounded-lg border p-4"
        >
          <span>{channel.replaceAll("_", " ")}</span>
          <Switch
            disabled={busy || !preferences}
            checked={
              Boolean(preferences) &&
              !preferences!.some(
                (row) =>
                  row.channel === channel &&
                  !row.enabled &&
                  ["*", "reader.chapter"].includes(row.notificationType)
              )
            }
            onCheckedChange={(enabled) => {
              setBusy(true)
              setError(null)
              void setReaderNotificationPreference(channel, enabled)
                .then(refresh)
                .catch(() => setError("Preference was not saved"))
                .finally(() => setBusy(false))
            }}
          />
        </label>
      ))}
    </section>
  )
}
