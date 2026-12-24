"use client"

import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import type { FieldValues } from "react-hook-form"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import * as z from "zod"
import { authClient, useSession } from "@/lib/auth/auth-client"

type UpdateUserPayload = Parameters<typeof authClient.updateUser>[0]

interface UseSettingsFormOptions<TValues extends UpdateUserPayload & FieldValues> {
  schema: z.ZodType<TValues, TValues>
  values: TValues
  successMessage: string
  refetchSession?: boolean
}

export function useSettingsForm<TValues extends UpdateUserPayload & FieldValues>({
  schema,
  values,
  successMessage,
  refetchSession = false,
}: UseSettingsFormOptions<TValues>) {
  const router = useRouter()
  const { refetch } = useSession()

  const form = useForm<TValues>({
    resolver: zodResolver(schema),
    values,
    mode: "onChange",
  })

  async function onSubmit(formValues: TValues) {
    try {
      const result = await authClient.updateUser(formValues)

      if (result.error) {
        toast.error(result.error.message)
        return
      }

      toast.success(successMessage)
      if (refetchSession) {
        await refetch()
      }
      router.refresh()
      form.reset(formValues)
    } catch {
      toast.error("Something went wrong")
    }
  }

  return {
    form,
    onSubmit,
    isSubmitting: form.formState.isSubmitting,
    isDirty: form.formState.isDirty,
  }
}
