"use client"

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
import {
  editionMetadataFormSchema,
  volumeMetadataFormSchema,
} from "@/schemas/publication-metadata-form"
import type { Edition } from "@/utils/reader-types"

export function EditionMetadata({
  edition,
  groups,
  busy,
  save,
}: {
  edition: Edition
  groups: { id: string; name: string }[]
  busy: boolean
  save: (body: unknown) => void
}) {
  const id = useId()
  const form = useForm({
    defaultValues: {
      title: edition.title ?? "",
      slug: edition.slug,
      language: edition.languageCode,
      type: edition.type,
      group: edition.groupId ?? "",
    },
    validators: { onSubmit: editionMetadataFormSchema },
    onSubmit: ({ value: { group, ...values } }) =>
      save({ ...values, groupId: group || null }),
  })

  return (
    <form
      className="flex flex-col gap-3 rounded-lg border p-3"
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <h3 className="font-semibold">Sửa phiên bản đang chọn</h3>
      <FieldGroup>
        <form.Field name="title">
          {(field) => {
            const invalid =
              field.state.meta.isTouched && !field.state.meta.isValid
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={id + field.name}>Tên phiên bản</FieldLabel>
                <Input
                  id={id + field.name}
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                />
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>
        <form.Field name="slug">
          {(field) => {
            const invalid =
              field.state.meta.isTouched && !field.state.meta.isValid
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={id + field.name}>
                  Slug phiên bản
                </FieldLabel>
                <Input
                  id={id + field.name}
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                />
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>
        <form.Field name="language">
          {(field) => {
            const invalid =
              field.state.meta.isTouched && !field.state.meta.isValid
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={id + field.name}>
                  Ngôn ngữ phiên bản
                </FieldLabel>
                <Input
                  id={id + field.name}
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                />
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>
        <form.Field name="type">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={id + field.name}>Loại phiên bản</FieldLabel>
              <NativeSelect
                id={id + field.name}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) =>
                  field.handleChange(event.target.value as Edition["type"])
                }
              >
                {["original", "official", "fan_translation"].map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </NativeSelect>
            </Field>
          )}
        </form.Field>
        <form.Field name="group">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={id + field.name}>Nhóm phụ trách</FieldLabel>
              <NativeSelect
                id={id + field.name}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              >
                <option value="">Không gán nhóm</option>
                {edition.groupId &&
                  !groups.some((group) => group.id === edition.groupId) && (
                    <option value={edition.groupId}>Nhóm hiện tại</option>
                  )}
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          )}
        </form.Field>
      </FieldGroup>
      <p className="text-sm text-muted-foreground">
        Sửa thông tin phiên bản đưa tác phẩm về nháp để bạn kiểm tra và xuất bản
        lại.
      </p>
      <Button disabled={busy} type="submit">
        Lưu phiên bản
      </Button>
    </form>
  )
}

export interface ReaderVolume {
  id: string
  title: string
  number: string
  sortOrder: number
}

export function VolumeMetadata({
  volume,
  busy,
  save,
}: {
  volume: ReaderVolume
  busy: boolean
  save: (body: unknown) => void
}) {
  const id = useId()
  const form = useForm({
    defaultValues: {
      title: volume.title ?? "",
      number: volume.number,
      order: String(volume.sortOrder),
    },
    validators: { onSubmit: volumeMetadataFormSchema },
    onSubmit: ({ value: { title, number, order } }) =>
      save({ title, number, sortOrder: Number(order) }),
  })

  return (
    <form
      className="flex flex-col gap-3 rounded-lg border p-3"
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <FieldGroup>
        <div className="grid gap-2 sm:grid-cols-3">
          <form.Field name="title">
            {(field) => {
              const invalid =
                field.state.meta.isTouched && !field.state.meta.isValid
              return (
                <Field data-invalid={invalid}>
                  <FieldLabel htmlFor={id + field.name}>Tên tập</FieldLabel>
                  <Input
                    id={id + field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    aria-invalid={invalid}
                  />
                  {invalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              )
            }}
          </form.Field>
          <form.Field name="number">
            {(field) => {
              const invalid =
                field.state.meta.isTouched && !field.state.meta.isValid
              return (
                <Field data-invalid={invalid}>
                  <FieldLabel htmlFor={id + field.name}>Số tập</FieldLabel>
                  <Input
                    id={id + field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    aria-invalid={invalid}
                  />
                  {invalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              )
            }}
          </form.Field>
          <form.Field name="order">
            {(field) => {
              const invalid =
                field.state.meta.isTouched && !field.state.meta.isValid
              return (
                <Field data-invalid={invalid}>
                  <FieldLabel htmlFor={id + field.name}>Thứ tự tập</FieldLabel>
                  <Input
                    id={id + field.name}
                    name={field.name}
                    value={field.state.value}
                    type="number"
                    min={0}
                    max={100000}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    aria-invalid={invalid}
                  />
                  {invalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              )
            }}
          </form.Field>
        </div>
      </FieldGroup>
      <Button type="submit" variant="outline" disabled={busy}>
        Lưu tập {volume.number}
      </Button>
    </form>
  )
}
