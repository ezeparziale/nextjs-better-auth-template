"use client"

import { Controller } from "react-hook-form"
import * as z from "zod"
import type { UserSettings } from "@/data/auth/get-user-settings"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { SettingsCardForm } from "../../_components/settings-card-form"
import { useSettingsForm } from "../../_components/use-settings-form"

const schema = z.object({
  bio: z
    .string()
    .max(500, { message: "Bio must be less than 500 characters" })
    .optional(),
})

export default function BioForm({ user }: { user: UserSettings }) {
  const { form, onSubmit, isSubmitting, isDirty } = useSettingsForm({
    schema,
    values: { bio: user.bio },
    successMessage: "Bio updated successfully.",
  })

  return (
    <SettingsCardForm
      id="form-profile-bio"
      title="Bio"
      description="Write a short bio about yourself."
      onSubmit={form.handleSubmit(onSubmit)}
      isSubmitting={isSubmitting}
      isDirty={isDirty}
    >
      <Controller
        name="bio"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Bio</FieldLabel>
            <Textarea
              {...field}
              id={field.name}
              placeholder="Tell us a little bit about yourself"
              className="resize-none"
              disabled={isSubmitting}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
    </SettingsCardForm>
  )
}
