"use client"

import { Controller } from "react-hook-form"
import * as z from "zod"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SettingsCardForm } from "../../_components/settings-card-form"
import { useSettingsForm } from "../../_components/use-settings-form"

const schema = z.object({
  jobTitle: z
    .string()
    .max(100, { message: "Job title must be less than 100 characters" })
    .optional(),
  company: z
    .string()
    .max(100, { message: "Company name must be less than 100 characters" })
    .optional(),
  department: z
    .string()
    .max(100, { message: "Department name must be less than 100 characters" })
    .optional(),
  location: z
    .string()
    .max(100, { message: "Location must be less than 100 characters" })
    .optional(),
})

export default function JobDetailsForm({
  jobTitle,
  company,
  department,
  location,
}: {
  jobTitle: string | null | undefined
  company: string | null | undefined
  department: string | null | undefined
  location: string | null | undefined
}) {
  const { form, onSubmit, isSubmitting, isDirty } = useSettingsForm({
    schema,
    values: {
      jobTitle: jobTitle ?? "",
      company: company ?? "",
      department: department ?? "",
      location: location ?? "",
    },
    successMessage: "Job details updated successfully.",
  })

  return (
    <SettingsCardForm
      id="form-profile-job"
      title="Job Details"
      description="Add your professional information."
      onSubmit={form.handleSubmit(onSubmit)}
      isSubmitting={isSubmitting}
      isDirty={isDirty}
    >
      <Controller
        name="jobTitle"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Job Title</FieldLabel>
            <Input
              {...field}
              id={field.name}
              placeholder="Software Engineer"
              disabled={isSubmitting}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="company"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Company</FieldLabel>
            <Input
              {...field}
              id={field.name}
              placeholder="Acme Inc."
              disabled={isSubmitting}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="department"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Department</FieldLabel>
            <Input
              {...field}
              id={field.name}
              placeholder="Engineering"
              disabled={isSubmitting}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="location"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Location</FieldLabel>
            <Input
              {...field}
              id={field.name}
              placeholder="San Francisco, CA"
              disabled={isSubmitting}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
    </SettingsCardForm>
  )
}
