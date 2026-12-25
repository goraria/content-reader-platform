"use client"
import { DatePickerInput } from "@/components/shared/date-picker"
import { useEffect, useId, useState } from "react"
import { useForm, useStore } from "@gorth-com/primitive/cores/tanstack/form"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field"
import { Input } from "@gorth-com/primitive/default/input"
import { Textarea } from "@gorth-com/primitive/default/textarea"
import type { z } from "@gorth-com/structure/cores/zod"
import { UploadPages, type EditorPage } from "@/components/reader/upload-pages"
import type { ReaderVolume } from "@/components/form/publication-metadata"
import {
  StudioSelectControl,
  StudioTextControl,
} from "@/components/form/studio-workflow"
import { useReaderUnsaved } from "@/hooks/use-reader-unsaved"
import {
  chapterDraftFormSchema,
  chapterScheduleFormSchema,
} from "@/schemas/reader"
import type { ChapterData } from "@/utils/reader-types"
import { chapterCreateFormSchema } from "@/schemas/studio-workflow-form"
import { chapterFormats } from "@/utils/renderer"

type NewChapter = z.output<typeof chapterCreateFormSchema>

export function ChapterCreateForm({
  editionId,
  initialFormat,
  volumes,
  pending,
  onSave,
}: {
  editionId: string
  initialFormat: NewChapter["contentType"]
  volumes: ReaderVolume[]
  pending: boolean
  onSave: (value: NewChapter) => Promise<void>
}) {
  const id = useId()
  const [uploading, setUploading] = useState(false)
  const form = useForm({
    defaultValues: {
      number: "",
      title: "",
      contentType: initialFormat,
      text: "",
      sourceNote: "",
      volumeId: "",
      pages: [] as EditorPage[],
    },
    validators: { onSubmit: chapterCreateFormSchema },
    onSubmit: ({ value }) => {
      if (!pending && !uploading)
        return onSave(chapterCreateFormSchema.parse(value))
    },
  })
  useEffect(() => {
    form.setFieldValue("volumeId", "", { dontUpdateMeta: true })
  }, [editionId, form])
  const contentType = useStore(form.store, (state) => state.values.contentType)
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <FieldGroup>
        <form.Field name="volumeId">
          {(field) => (
            <StudioSelectControl
              id={id + field.name}
              name={field.name}
              label="Tập của chương"
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
              errors={field.state.meta.errors}
              options={[
                { value: "", label: "Chương không thuộc tập" },
                ...volumes.map((volume) => ({
                  value: volume.id,
                  label: `Tập ${volume.number} · ${volume.title}`,
                })),
              ]}
            />
          )}
        </form.Field>
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              { name: "number", label: "Số chương" },
              { name: "title", label: "Tên chương" },
            ] as const
          ).map(({ name, label }) => (
            <form.Field key={name} name={name}>
              {(field) => (
                <StudioTextControl
                  id={id + name}
                  name={field.name}
                  label={label}
                  value={field.state.value}
                  onChange={field.handleChange}
                  onBlur={field.handleBlur}
                  errors={field.state.meta.errors}
                />
              )}
            </form.Field>
          ))}
        </div>
        <form.Field name="contentType">
          {(field) => (
            <StudioSelectControl
              id={id + field.name}
              name={field.name}
              label="Định dạng chương"
              value={field.state.value}
              onChange={(value) => {
                const format = chapterFormats.find(
                  (option) => option.value === value
                )
                if (format) field.handleChange(format.value)
              }}
              onBlur={field.handleBlur}
              errors={field.state.meta.errors}
              options={chapterFormats}
            />
          )}
        </form.Field>
        {contentType !== "images" && (
          <form.Field name="text">
            {(field) => (
              <StudioTextControl
                id={id + field.name}
                name={field.name}
                label="Nội dung chương"
                value={field.state.value}
                onChange={field.handleChange}
                onBlur={field.handleBlur}
                errors={field.state.meta.errors}
                multiline
                rows={12}
                placeholder="Văn bản chương gốc, đoạn cách nhau một dòng trống…"
              />
            )}
          </form.Field>
        )}
        <form.Field name="sourceNote">
          {(field) => (
            <StudioTextControl
              id={id + field.name}
              name={field.name}
              label="Nguồn dịch/chú thích"
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
              errors={field.state.meta.errors}
            />
          )}
        </form.Field>
        {contentType !== "text" && (
          <form.Field name="pages">
            {(field) => (
              <Field data-invalid={!field.state.meta.isValid}>
                <FieldLabel>Ảnh chương</FieldLabel>
                <UploadPages
                  pages={field.state.value}
                  onChange={field.handleChange}
                  onBusy={setUploading}
                />
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          </form.Field>
        )}
        <form.Subscribe
          selector={(state) =>
            [state.isSubmitting, state.values.number] as const
          }
        >
          {([submitting, number]) => (
            <div>
              <Button
                type="submit"
                disabled={pending || uploading || submitting || !number}
              >
                Lưu chương nháp
              </Button>
            </div>
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  )
}

export function ChapterDraftForm({
  data,
  pending,
  onSave,
}: {
  data: ChapterData
  pending: boolean
  onSave: (value: z.output<typeof chapterDraftFormSchema>) => Promise<void>
}) {
  const id = useId()
  const [uploading, setUploading] = useState(false)
  const initial = {
    title: data.chapter.title,
    text: data.content?.text ?? "",
    pages: data.pages.map((page) => ({
      assetId: page.assetId,
      width: page.width,
      height: page.height,
      alt: page.alt ?? "",
    })),
  }
  const form = useForm({
    defaultValues: initial,
    validators: { onSubmit: chapterDraftFormSchema },
    onSubmit: ({ value }) => {
      if (!pending && !uploading)
        return onSave(chapterDraftFormSchema.parse(value))
    },
  })
  const values = useStore(form.store, (state) => state.values)
  useReaderUnsaved(
    !pending &&
      (values.title !== initial.title ||
        values.text !== initial.text ||
        JSON.stringify(values.pages) !== JSON.stringify(initial.pages))
  )

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <FieldGroup>
        <form.Field name="title">
          {(field) => (
            <Field data-invalid={!field.state.meta.isValid}>
              <FieldLabel htmlFor={id + field.name}>Tiêu đề chương</FieldLabel>
              <Input
                id={id + field.name}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                aria-invalid={!field.state.meta.isValid}
                onChange={(event) => field.handleChange(event.target.value)}
              />
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>
        {data.chapter.contentType !== "images" && (
          <form.Field name="text">
            {(field) => (
              <Field data-invalid={!field.state.meta.isValid}>
                <FieldLabel htmlFor={id + field.name}>
                  Nội dung chương
                </FieldLabel>
                <Textarea
                  id={id + field.name}
                  name={field.name}
                  rows={20}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  aria-invalid={!field.state.meta.isValid}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          </form.Field>
        )}
        {data.chapter.contentType !== "text" && (
          <form.Field name="pages">
            {(field) => (
              <Field>
                <FieldLabel>Ảnh chương</FieldLabel>
                <UploadPages
                  pages={field.state.value}
                  onChange={field.handleChange}
                  onBusy={setUploading}
                />
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          </form.Field>
        )}
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(submitting) => (
            <div>
              <Button
                type="submit"
                disabled={pending || uploading || submitting}
              >
                Lưu bản nháp
              </Button>
            </div>
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  )
}

export function ChapterScheduleForm({
  disabled,
  onSchedule,
}: {
  disabled: boolean
  onSchedule: (availableAt: string) => Promise<void>
}) {
  const id = useId()
  const form = useForm({
    defaultValues: { availableAt: "" },
    validators: { onSubmit: chapterScheduleFormSchema },
    onSubmit: ({ value }) =>
      disabled
        ? undefined
        : onSchedule(new Date(value.availableAt).toISOString()),
  })
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <div className="flex flex-wrap items-end gap-2">
        <form.Field name="availableAt">
          {(field) => (
            <Field data-invalid={!field.state.meta.isValid}>
              <FieldLabel htmlFor={id}>Ngày giờ xuất bản</FieldLabel>
              <DatePickerInput
                id={id}
                name={field.name}
                withTime
                disabled={disabled}
                value={field.state.value}
                onBlur={field.handleBlur}
                aria-invalid={!field.state.meta.isValid}
                onValueChange={(next) => field.handleChange(next)}
              />
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(submitting) => (
            <Button
              variant="outline"
              type="submit"
              disabled={disabled || submitting}
            >
              Lên lịch
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  )
}
