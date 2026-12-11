"use client"

import { useId } from "react"
import { useForm } from "@gorth-com/primitive/cores/tanstack/form"
import { Button } from "@gorth-com/primitive/custom/button"
import { FieldDescription, FieldGroup } from "@gorth-com/primitive/default/field"
import { StudioSelectControl, StudioTextControl } from "@/components/form/studio-workflow"
import { storyDraftFormSchema, storyMetadataFormSchema } from "@/schemas/reader"
import type { z } from "@gorth-com/structure/cores/zod"

type Draft = z.output<typeof storyDraftFormSchema>
type Metadata = z.output<typeof storyMetadataFormSchema>

export function StoryDraftForm({
  onCreate,
}: {
  onCreate: (value: Draft) => Promise<void>
}) {
  const id = useId()
  const form = useForm({
    defaultValues: {
      title: "",
      slug: "",
      type: storyDraftFormSchema.shape.type.enum.novel as Draft["type"],
    },
    validators: { onSubmit: storyDraftFormSchema },
    onSubmit: ({ value }) => onCreate(storyDraftFormSchema.parse(value)),
  })
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <FieldGroup>
        {(
          [
            {
              name: "title",
              label: "Tên tác phẩm",
              placeholder: "Tên tác phẩm",
            },
            {
              name: "slug",
              label: "Slug tác phẩm",
              placeholder: "ten-tac-pham",
            },
          ] as const
        ).map(({ name, label, placeholder }) => (
          <form.Field key={name} name={name}>
            {(field) => (
              <StudioTextControl
                id={id + name}
                name={field.name}
                label={label}
                placeholder={placeholder}
                value={field.state.value}
                errors={field.state.meta.errors}
                onBlur={field.handleBlur}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
        ))}
        <form.Field name="type">
          {(field) => (
            <StudioSelectControl
              id={id + field.name}
              name={field.name}
              label="Loại tác phẩm"
              options={storyDraftFormSchema.shape.type.options.map((value) => ({ value, label: value }))}
              value={field.state.value}
              errors={field.state.meta.errors}
              onBlur={field.handleBlur}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(submitting) => (
            <div>
              <Button type="submit" disabled={submitting}>
                Tạo bản thảo
              </Button>
            </div>
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  )
}

export function StoryMetadataForm({
  initial,
  pending,
  onSave,
}: {
  initial: Omit<Metadata, "rightsStatus"> & { rightsStatus: string }
  pending: boolean
  onSave: (value: Metadata) => Promise<void>
}) {
  const id = useId()
  const rights = storyMetadataFormSchema.shape.rightsStatus.safeParse(
    initial.rightsStatus
  )
  const form = useForm({
    defaultValues: {
      ...initial,
      rightsStatus: rights.success
        ? rights.data
        : storyMetadataFormSchema.shape.rightsStatus.enum.unknown,
    },
    validators: { onSubmit: storyMetadataFormSchema },
    onSubmit: ({ value }) => onSave(storyMetadataFormSchema.parse(value)),
  })
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <FieldGroup>
        {(
          [
            { name: "title", label: "Tên tác phẩm" },
            { name: "description", label: "Mô tả", multiline: true },
            {
              name: "rightsStatement",
              label: "Chứng cứ/quyền sử dụng",
              multiline: true,
              placeholder: "Quyền sử dụng, tác giả, đơn vị cấp phép…",
            },
            {
              name: "sourceUrl",
              label: "URL chứng cứ hoặc nguồn",
              placeholder: "https://…",
            },
          ] as const
        ).map(({ name, label, ...options }) => (
          <form.Field key={name} name={name}>
            {(field) => (
              <StudioTextControl
                {...options}
                id={id + name}
                name={field.name}
                label={label}
                value={field.state.value}
                errors={field.state.meta.errors}
                onBlur={field.handleBlur}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
        ))}
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="rating">
            {(field) => (
              <StudioSelectControl
                id={id + field.name}
                name={field.name}
                label="Nhãn độ tuổi"
                options={storyMetadataFormSchema.shape.rating.options.map((value) => ({ value, label: value }))}
                value={field.state.value}
                errors={field.state.meta.errors}
                onBlur={field.handleBlur}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
          <form.Field name="rightsStatus">
            {(field) => (
              <StudioSelectControl
                id={id + field.name}
                name={field.name}
                label="Quyền nội dung"
                options={storyMetadataFormSchema.shape.rightsStatus.options.map((value) => ({ value, label: value }))}
                value={field.state.value}
                errors={field.state.meta.errors}
                onBlur={field.handleBlur}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
        </div>
        <FieldDescription>
          Nguồn bên thứ ba cần quản trị viên kiểm tra trước khi xuất bản. Việc
          sửa tác phẩm đã xuất bản đưa tác phẩm về bản nháp.
        </FieldDescription>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(submitting) => (
            <div>
              <Button type="submit" disabled={pending || submitting}>
                Lưu thông tin
              </Button>
            </div>
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  )
}
