"use client"

import { useId } from "react"
import {
  useForm,
  type StandardSchemaV1,
} from "@gorth-com/primitive/cores/tanstack/form"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field"
import { Input } from "@gorth-com/primitive/default/input"
import { Textarea } from "@gorth-com/primitive/default/textarea"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/custom/select"

type Values = Record<string, string>
type Option = { value: string; label: string }

interface StudioFieldDefinition {
  name: string
  label: string
  placeholder?: string
  multiline?: boolean
  options?: Option[]
}

interface StudioControlProps {
  id: string
  label: string
  name?: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  placeholder?: string
  errors?: React.ComponentProps<typeof FieldError>["errors"]
}

export function StudioTextControl({
  id,
  label,
  name,
  value,
  onChange,
  onBlur,
  placeholder,
  errors,
  multiline,
  rows,
  search,
}: StudioControlProps & { multiline?: boolean; rows?: number; search?: boolean }) {
  const invalid = Boolean(errors?.length)
  const props = {
    id,
    name,
    value,
    onBlur,
    placeholder,
    "aria-invalid": invalid,
    onChange: (
      event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => onChange(event.target.value),
  }
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {multiline ? (
        <Textarea {...props} rows={rows} />
      ) : (
        <Input {...props} type={search ? "search" : "text"} />
      )}
      <FieldError errors={errors} />
    </Field>
  )
}

export function StudioSelectControl<T extends string>({
  id,
  label,
  name,
  value,
  options,
  onChange,
  onBlur,
  placeholder,
  errors,
}: Omit<StudioControlProps, "onChange"> & {
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  const invalid = Boolean(errors?.length)
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        name={name}
        items={options}
        value={value}
        onValueChange={(next) => {
          const option = options.find(({ value }) => value === next)
          if (option) onChange(option.value)
        }}
      >
        <SelectTrigger
          id={id}
          className="w-full"
          onBlur={onBlur}
          aria-invalid={invalid}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <FieldError errors={errors} />
    </Field>
  )
}

export function StudioWorkflowForm({
  initial,
  schema,
  fields,
  pending,
  onSave,
  onFieldChange,
  actions,
}: {
  initial: Values
  schema: StandardSchemaV1
  fields: StudioFieldDefinition[]
  pending: boolean
  onSave: (values: Values, action: string) => Promise<void>
  onFieldChange?: (name: string, value: string) => void
  actions: {
    id: string
    label: string
    isDisabled?: (values: Values) => boolean
  }[]
}) {
  const id = useId()
  const form = useForm({
    defaultValues: initial,
    validators: { onSubmit: schema as StandardSchemaV1<Values, unknown> },
    onSubmitMeta: actions[0]?.id ?? "",
    onSubmit: ({ value, meta }) => onSave(value, meta),
  })
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const actionId =
          (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ??
          actions[0]?.id
        const action = actions.find(({ id }) => id === actionId)
        if (!action || pending || action.isDisabled?.(form.state.values)) return
        void form.handleSubmit(action.id)
      }}
    >
      <FieldGroup>
        {fields.map(({ name, label, multiline, placeholder, options }) => (
          <form.Field key={name} name={name}>
            {(field) => {
              const props = {
                id: id + name,
                name,
                label,
                value: field.state.value ?? "",
                errors: field.state.meta.errors,
                onBlur: field.handleBlur,
                onChange: (value: string) => {
                  field.handleChange(value)
                  onFieldChange?.(name, value)
                },
                placeholder,
              }
              return options ? (
                <StudioSelectControl {...props} options={options} />
              ) : (
                <StudioTextControl {...props} multiline={multiline} />
              )
            }}
          </form.Field>
        ))}
        <form.Subscribe
          selector={(state) => [state.isSubmitting, state.values] as const}
        >
          {([submitting, values]) => (
            <div className="flex flex-wrap gap-2">
              {actions.map((action) => (
                <Button
                  key={action.id}
                  type="submit"
                  value={action.id}
                  disabled={
                    pending || submitting || action.isDisabled?.(values)
                  }
                >
                  {action.label}
                </Button>
              ))}
            </div>
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  )
}
