"use client"

import { Controller } from "react-hook-form"
import * as z from "zod"
import type { UserSettings } from "@/data/auth/get-user-settings"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SettingsCardForm } from "../../_components/settings-card-form"
import { useSettingsForm } from "../../_components/use-settings-form"

const schema = z.object({
  phone: z
    .string()
    .max(20, { message: "Phone number must be less than 20 characters" })
    .optional(),
})

export default function PhoneForm({ user }: { user: UserSettings }) {
  const { form, onSubmit, isSubmitting, isDirty } = useSettingsForm({
    schema,
    values: { phone: user.phone },
    successMessage: "Phone number updated successfully.",
  })

  return (
    <SettingsCardForm
      id="form-profile-phone"
      title="Phone"
      description="Add a phone number to your profile."
      onSubmit={form.handleSubmit(onSubmit)}
      isSubmitting={isSubmitting}
      isDirty={isDirty}
    >
      <Controller
        name="phone"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Phone</FieldLabel>
            <Input
              {...field}
              id={field.name}
              placeholder="+1 (555) 000-0000"
              disabled={isSubmitting}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
    </SettingsCardForm>
  )
}
