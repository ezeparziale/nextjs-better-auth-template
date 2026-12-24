"use client"

import { Controller } from "react-hook-form"
import * as z from "zod"
import type { UserSettings } from "@/data/auth/get-user-settings"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SettingsCardForm } from "../../_components/settings-card-form"
import { useSettingsForm } from "../../_components/use-settings-form"

const schema = z.object({
  name: z
    .string()
    .min(1, { message: "Name is required" })
    .max(32, { message: "Name must be less than 32 characters" })
    .regex(/^[a-zA-Z\s'-]+$/, {
      message: "Name can only contain letters, spaces, hyphens, and apostrophes",
    })
    .transform((val) => val.trim()),
})

export default function NameForm({ user }: { user: UserSettings }) {
  const { form, onSubmit, isSubmitting, isDirty } = useSettingsForm({
    schema,
    values: { name: user.name },
    successMessage: "Name updated successfully.",
    refetchSession: true,
  })

  return (
    <SettingsCardForm
      id="form-profile-name"
      title="Name"
      description="Enter your fullname or a display name."
      onSubmit={form.handleSubmit(onSubmit)}
      isSubmitting={isSubmitting}
      isDirty={isDirty}
    >
      <Controller
        name="name"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Name</FieldLabel>
            <Input
              {...field}
              id={field.name}
              aria-invalid={fieldState.invalid}
              aria-label="Name user"
              disabled={isSubmitting}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
    </SettingsCardForm>
  )
}
