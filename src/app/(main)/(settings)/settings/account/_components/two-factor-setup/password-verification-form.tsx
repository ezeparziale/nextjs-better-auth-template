"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { authClient } from "@/lib/auth/auth-client"
import {
  EnableTwoFactorAuthForm,
  enableTwoFactorAuthSchema,
} from "@/schemas/two-factor"
import { Button } from "@/components/ui/button"
import { DialogClose, DialogFooter } from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import type { TwoFactorData } from "./types"

export function PasswordVerificationForm({
  onSuccess,
}: {
  onSuccess: (data: TwoFactorData) => void
}) {
  const [isVerifying, setIsVerifying] = useState(false)

  const form = useForm<EnableTwoFactorAuthForm>({
    resolver: zodResolver(enableTwoFactorAuthSchema),
    defaultValues: {
      password: "",
    },
  })

  async function onSubmit(values: EnableTwoFactorAuthForm) {
    setIsVerifying(true)

    try {
      const result = await authClient.twoFactor.enable({
        password: values.password,
        method: "totp",
      })

      if (result.error) {
        toast.error(result.error.message || "Failed to enable 2FA")
        return
      }

      const data = result.data
      if (data && data.method === "totp") {
        onSuccess({ totpURI: data.totpURI, backupCodes: data.backupCodes })
      } else {
        throw new Error("expected totp")
      }
    } catch {
      toast.error("Failed to enable 2FA")
    } finally {
      setIsVerifying(false)
    }
  }

  return (
    <Form {...form}>
      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <Input type="password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={isVerifying}>
              Cancel
            </Button>
          </DialogClose>
          <Button type="submit" disabled={isVerifying}>
            {isVerifying ? (
              <>
                <Spinner /> Verifying…
              </>
            ) : (
              "Continue"
            )}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  )
}
