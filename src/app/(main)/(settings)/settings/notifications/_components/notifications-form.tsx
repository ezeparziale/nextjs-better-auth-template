"use client"

import { Controller } from "react-hook-form"
import * as z from "zod"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"
import { SettingsCardForm } from "../../_components/settings-card-form"
import { useSettingsForm } from "../../_components/use-settings-form"

const schema = z.object({
  notificationNewLoginEmail: z.boolean(),
})

interface NotificationsFormProps {
  notificationNewLoginEmail: boolean
}

export default function NotificationsForm({
  notificationNewLoginEmail,
}: NotificationsFormProps) {
  const { form, onSubmit, isSubmitting, isDirty } = useSettingsForm({
    schema,
    values: { notificationNewLoginEmail },
    successMessage: "Notification preferences updated successfully.",
    refetchSession: true,
  })

  return (
    <SettingsCardForm
      id="form-notifications"
      title="Email notifications"
      description="Choose which account-related emails you want to receive."
      onSubmit={form.handleSubmit(onSubmit)}
      isSubmitting={isSubmitting}
      isDirty={isDirty}
      className="overflow-hidden"
    >
      <FieldLabel htmlFor="form-notification-new-login-email">
        <Controller
          name="notificationNewLoginEmail"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field
              orientation="horizontal"
              data-invalid={fieldState.invalid}
              className="w-full"
            >
              <FieldContent>
                <FieldTitle>New login detected</FieldTitle>
                <FieldDescription>
                  Receive an email when a new sign-in is detected on your account.
                </FieldDescription>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </FieldContent>
              <Switch
                id="form-notification-new-login-email"
                name={field.name}
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={isSubmitting}
                aria-invalid={fieldState.invalid}
                aria-label="Toggle new login detected emails"
              />
            </Field>
          )}
        />
      </FieldLabel>
    </SettingsCardForm>
  )
}
