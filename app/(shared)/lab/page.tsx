"use client"

import { Button } from "@gorth-com/primitive/custom/button"
import { useAuth } from "@/hooks/use-auth"
import { Spinner } from "@gorth-com/primitive/pattern/spinner"
import { useState } from "react"
import { IconDefault } from "@/assets/icon"

export default function LabPage() {
  const { signingIn, authenticated, loading, login, account, error, refresh } =
    useAuth()
  const [refreshing, setRefreshing] = useState(false)
  const result = account ?? error ?? null

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-semibold">SSO session lab</h1>
        <p className="text-sm text-muted-foreground">
          Kiểm tra thông tin phiên đăng nhập hiện tại qua luồng auth của Reader.
        </p>
      </section>

      <div className="flex w-full justify-center">
        <IconDefault className="size-96" title="Gorth" />
      </div>

      {!loading && !authenticated ? (
        <Button
          disabled={signingIn}
          aria-busy={signingIn}
          onClick={() => login("/lab")}
        >
          Sign in with SSO
        </Button>
      ) : null}

      <Button
        variant="outline"
        onClick={async () => {
          setRefreshing(true)
          try {
            await refresh()
          } finally {
            setRefreshing(false)
          }
        }}
        disabled={refreshing || loading || !authenticated}
      >
        {refreshing ? (
          <Spinner variant="infinite" size={16} />
        ) : (
          "Refresh session"
        )}
      </Button>

      <pre className="max-h-[32rem] overflow-auto rounded-md border bg-muted p-4 text-xs">
        {JSON.stringify(result, null, 2)}
      </pre>
    </main>
  )
}
