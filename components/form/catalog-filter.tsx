"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useId } from "react"
import { useForm } from "@gorth-com/primitive/cores/tanstack/form"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field"
import { Input } from "@gorth-com/primitive/default/input"
import { NativeSelect } from "@gorth-com/primitive/default/native-select"
import { catalogFilterFormSchema } from "@/schemas/catalog-filter-form"
import { getCatalogFilterChoices, getCatalogFilterFields } from "@/utils/renderer"
import type { ReaderSearchParams } from "@/utils/reader-types"

function TagFilter({
  name,
  value,
  onChange,
  onBlur,
  options,
}: {
  name: "tags" | "exclude"
  value: string
  onChange: (value: string) => void
  onBlur: () => void
  options: string[]
}) {
  return (
    <Field>
      <FieldLabel htmlFor={name}>
        {name === "tags" ? "Bao gồm thể loại / tag" : "Loại trừ thể loại / tag"}
      </FieldLabel>
      <Input
        id={name}
        name={name}
        value={value}
        maxLength={1000}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
      />
      {options.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm">Chọn tag</summary>
          <div className="mt-2 flex max-h-48 flex-wrap gap-2 overflow-auto">
            {options.map((tag) => {
              const list = value
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean)
              const selected = list.includes(tag)
              return (
                <Button
                  key={tag}
                  type="button"
                  size="sm"
                  variant={selected ? "default" : "outline"}
                  aria-pressed={selected}
                  onClick={() => {
                    const next = (
                      selected
                        ? list.filter((item) => item !== tag)
                        : [...list, tag]
                    ).join(", ")
                    if (next.length <= 1000) onChange(next)
                  }}
                >
                  {tag}
                </Button>
              )
            })}
          </div>
        </details>
      )}
    </Field>
  )
}

export function CatalogFilterForm({
  params,
  path,
  advanced,
  people,
  tags,
}: {
  params: ReaderSearchParams
  path: string
  advanced: boolean
  people: { id: string; name: string }[]
  tags: string[]
}) {
  const id = useId()
  const router = useRouter()
  const form = useForm({
    defaultValues: {
      q: String(params.q ?? ""),
      sort: String(params.sort ?? "updated"),
      type: String(params.type ?? ""),
      status: String(params.status ?? ""),
      rating: String(params.rating ?? ""),
      language: String(params.language ?? ""),
      author: String(params.author ?? ""),
      year: String(params.year ?? ""),
      tags: String(params.tags ?? ""),
      exclude: String(params.exclude ?? ""),
    },
    validators: { onSubmit: catalogFilterFormSchema },
    onSubmit: ({ value }) => {
      const query = new URLSearchParams({ q: value.q, sort: value.sort })
      if (params.group) query.set("group", String(params.group))
      if (params.collection) query.set("collection", String(params.collection))
      if (!advanced && params.author) query.set("author", String(params.author))
      if (advanced) {
        for (const name of [
          "type",
          "status",
          "rating",
          "language",
          "author",
          "year",
          "tags",
          "exclude",
        ] as const) {
          query.set(name, value[name])
        }
      }
      router.push(path + "?" + query.toString())
    },
  })
  const fields = getCatalogFilterFields(advanced)
  const choices = getCatalogFilterChoices(advanced, params.author, people)

  return (
    <form
      className="flex flex-col gap-3 rounded-xl border bg-card p-4"
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <FieldGroup>
        <div className="grid items-end gap-3 md:grid-cols-2 xl:grid-cols-4">
          {fields.map(({ name, label, placeholder, type }) => (
            <form.Field key={name} name={name}>
              {(field) => {
                const invalid =
                  field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={invalid}>
                    <FieldLabel htmlFor={id + name}>{label}</FieldLabel>
                    <Input
                      id={id + name}
                      name={field.name}
                      type={type}
                      value={field.state.value}
                      placeholder={placeholder}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                      min={type === "number" ? 1000 : undefined}
                      max={type === "number" ? 2200 : undefined}
                      aria-invalid={invalid}
                    />
                    {invalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>
          ))}
          {choices.map(({ name, label, items }) => (
            <form.Field key={name} name={name}>
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={id + name}>{label}</FieldLabel>
                  <NativeSelect
                    id={id + name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  >
                    {items.map(([value, text]) => (
                      <option key={value} value={value}>
                        {text}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              )}
            </form.Field>
          ))}
          {advanced &&
            (["tags", "exclude"] as const).map((name) => (
              <form.Field key={name} name={name}>
                {(field) => (
                  <TagFilter
                    name={name}
                    value={field.state.value}
                    onChange={field.handleChange}
                    onBlur={field.handleBlur}
                    options={tags}
                  />
                )}
              </form.Field>
            ))}
        </div>
      </FieldGroup>
      <div className="flex gap-3">
        <Button type="submit">Tìm kiếm</Button>
        <Button
          variant="ghost"
          nativeButton={false}
          render={<Link href={path} />}
        >
          Đặt lại
        </Button>
      </div>
    </form>
  )
}
