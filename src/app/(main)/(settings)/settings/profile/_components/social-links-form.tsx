"use client"

import { Controller } from "react-hook-form"
import * as z from "zod"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SettingsCardForm } from "../../_components/settings-card-form"
import { useSettingsForm } from "../../_components/use-settings-form"

const schema = z.object({
  websiteUrl: z.url({ message: "Invalid URL" }).optional().or(z.literal("")),
  linkedinUrl: z.url({ message: "Invalid URL" }).optional().or(z.literal("")),
  githubUrl: z.url({ message: "Invalid URL" }).optional().or(z.literal("")),
  xUrl: z.url({ message: "Invalid URL" }).optional().or(z.literal("")),
})

export default function SocialLinksForm({
  websiteUrl,
  linkedinUrl,
  githubUrl,
  xUrl,
}: {
  websiteUrl: string | null | undefined
  linkedinUrl: string | null | undefined
  githubUrl: string | null | undefined
  xUrl: string | null | undefined
}) {
  const { form, onSubmit, isSubmitting, isDirty } = useSettingsForm({
    schema,
    values: {
      websiteUrl: websiteUrl ?? "",
      linkedinUrl: linkedinUrl ?? "",
      githubUrl: githubUrl ?? "",
      xUrl: xUrl ?? "",
    },
    successMessage: "Social links updated successfully.",
  })

  return (
    <SettingsCardForm
      id="form-profile-social"
      title="Social Links"
      description="Add your social media profiles."
      onSubmit={form.handleSubmit(onSubmit)}
      isSubmitting={isSubmitting}
      isDirty={isDirty}
    >
      <Controller
        name="websiteUrl"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Website</FieldLabel>
            <Input
              {...field}
              id={field.name}
              placeholder="https://example.com"
              disabled={isSubmitting}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="linkedinUrl"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>LinkedIn</FieldLabel>
            <Input
              {...field}
              id={field.name}
              placeholder="https://linkedin.com/in/username"
              disabled={isSubmitting}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="githubUrl"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>GitHub</FieldLabel>
            <Input
              {...field}
              id={field.name}
              placeholder="https://github.com/username"
              disabled={isSubmitting}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="xUrl"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>X (Twitter)</FieldLabel>
            <Input
              {...field}
              id={field.name}
              placeholder="https://x.com/username"
              disabled={isSubmitting}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
    </SettingsCardForm>
  )
}
