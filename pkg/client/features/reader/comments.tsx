"use client"

import { useMemo, useState } from "react"
import { Heart, MessageCircle } from "@gorth/primitive/cores/lucide"
import { Avatar, AvatarFallback, AvatarImage } from "@gorth/primitive/custom/avatar"
import { Button } from "@gorth/primitive/custom/button"
import { Textarea } from "@gorth/primitive/default/textarea"

import { AuthRequiredDialog } from "@/components/auth-required-dialog"
import { useAuth } from "@/hooks/use-auth"
import {
  type ResourceComment,
  useResourceCommentMutation,
  useResourceCommentsQuery,
} from "@/services/resource-interactions"

const pageSize = 8

function currentPath() {
  return `${window.location.pathname}${window.location.search}`
}

export function ReaderComments({
  resource,
  resourceType,
  compact = false,
}: {
  resource: string
  resourceType: string
  compact?: boolean
}) {
  const auth = useAuth()
  const target = { resourceId: resource, resourceType }
  const comments = useResourceCommentsQuery({ ...target, limit: 50, offset: 0 })
  const [mutateComment, mutation] = useResourceCommentMutation()
  const [shown, setShown] = useState(compact ? 4 : pageSize)
  const [text, setText] = useState("")
  const [replyTo, setReplyTo] = useState<ResourceComment | null>(null)
  const [authDialogOpen, setAuthDialogOpen] = useState(false)
  const [returnTo, setReturnTo] = useState("/")
  const items = useMemo(() => comments.data?.data ?? [], [comments.data?.data])

  function requireAccount() {
    if (auth.authenticated) return true
    setReturnTo(currentPath())
    setAuthDialogOpen(true)
    return false
  }

  async function submitComment() {
    const content = text.trim()
    if (!content || !requireAccount()) return

    try {
      await mutateComment({
        ...target,
        action: "create",
        body: { content, ...(replyTo ? { parentId: replyTo.id } : {}) },
      }).unwrap()
      setText("")
      setReplyTo(null)
      setShown((current) => Math.max(current, pageSize))
    } catch {
      // The shared caller renders the API error.
    }
  }

  function react(item: ResourceComment) {
    if (!requireAccount()) return
    void mutateComment({
      ...target,
      commentId: item.id,
      action: "react",
      body: { type: "like" },
    }).unwrap().catch(() => undefined)
  }

  function edit(item: ResourceComment) {
    if (!requireAccount()) return
    const content = window.prompt("Edit comment", item.content)?.trim()
    if (!content) return
    void mutateComment({
      ...target,
      commentId: item.id,
      action: "update",
      body: { content },
    }).unwrap().catch(() => undefined)
  }

  function remove(item: ResourceComment) {
    if (!requireAccount() || !window.confirm("Delete this comment?")) return
    void mutateComment({
      ...target,
      commentId: item.id,
      action: "delete",
    }).unwrap().catch(() => undefined)
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        {!compact ? (
          <form
            className="flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              void submitComment()
            }}
          >
            {replyTo ? (
              <Button
                variant="ghost"
                type="button"
                className="self-start"
                onClick={() => setReplyTo(null)}
              >
                Replying to {replyTo.author.name} · Cancel
              </Button>
            ) : null}
            <Textarea
              aria-label="Comment content"
              placeholder={auth.authenticated ? "Share your thoughts..." : "Sign in to comment"}
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={10_000}
            />
            <Button
              type="submit"
              disabled={!text.trim() || mutation.isLoading}
              className="self-end"
            >
              Comment
            </Button>
          </form>
        ) : null}

        {items.slice(0, shown).map((item) => {
          const owned = auth.account?.id === item.author.id
          return (
            <article key={item.id} className="flex gap-3 border-b pb-4">
              <Avatar className="size-9 shrink-0">
                {item.author.image ? (
                  <AvatarImage src={item.author.image} alt={item.author.name} />
                ) : null}
                <AvatarFallback>
                  {(item.author.name || "G").slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold">{item.author.name}</span>
                  <time className="text-muted-foreground text-xs">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </time>
                </div>
                <p className="text-sm leading-6 break-words whitespace-pre-wrap">
                  {item.content}
                </p>
                {!compact ? (
                  <div className="flex flex-wrap gap-2">
                    <Button variant="ghost" size="sm" onClick={() => react(item)}>
                      <Heart /> {item.reactionCount}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (!requireAccount()) return
                        setReplyTo(item)
                      }}
                    >
                      <MessageCircle /> Reply ({item.replyCount})
                    </Button>
                    {owned ? (
                      <>
                        <Button variant="ghost" size="sm" onClick={() => edit(item)}>
                          Edit
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => remove(item)}>
                          Delete
                        </Button>
                      </>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </article>
          )
        })}

        {!comments.isLoading && !items.length ? (
          <p className="text-muted-foreground text-sm">No comments yet.</p>
        ) : null}

        {!compact && items.length ? (
          <div className="flex justify-center gap-2">
            <Button
              variant="outline"
              disabled={shown <= pageSize}
              onClick={() => setShown(pageSize)}
            >
              Hide comments
            </Button>
            <Button
              disabled={shown >= items.length}
              onClick={() => setShown((current) => Math.min(current + pageSize, items.length))}
            >
              Show more
            </Button>
          </div>
        ) : null}
      </div>

      <AuthRequiredDialog
        open={authDialogOpen}
        onOpenChange={setAuthDialogOpen}
        returnTo={returnTo}
      />
    </>
  )
}
