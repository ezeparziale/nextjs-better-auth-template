"use client"

import { useRef } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import z from "zod"
import { authClient } from "@/lib/auth/auth-client"
import { Button } from "@/components/ui/button"
import { DialogFooter } from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { Spinner } from "@/components/ui/spinner"

const FormSchema = z.object({
  code: z.string().min(6, {
    message: "Your one-time password must be 6 characters.",
  }),
})

type VerificationCodeForm = z.infer<typeof FormSchema>

export function VerificationInput({
  onSuccess,
  onBack,
}: {
  onSuccess: () => void
  onBack: () => void
}) {
  const hasAutoSubmitted = useRef(false)

  const form = useForm<VerificationCodeForm>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      code: "",
    },
  })

  const { isSubmitting } = form.formState

  async function onSubmit(values: VerificationCodeForm) {
    try {
      const res = await authClient.twoFactor.verifyTotp(values)
      if (res.error) {
        toast.error(res.error.message || "Failed to verify code")
        return
      }
      onSuccess()
    } catch {
      toast.error("Failed to verify code")
    }
  }

  return (
    <div>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex w-full flex-col items-center space-y-6"
        >
          <FormField
            control={form.control}
            name="code"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <InputOTP
                    inputMode="numeric"
                    maxLength={6}
                    pattern="[0-9]*"
                    autoFocus
                    aria-label="Six digit verification code"
                    {...field}
                    onChange={(value) => {
                      const numericValue = value.replace(/\D/g, "")
                      field.onChange(numericValue)

                      if (value.length === 6 && !hasAutoSubmitted.current) {
                        hasAutoSubmitted.current = true
                        form.handleSubmit(onSubmit)()
                      }

                      if (value.length < 6) {
                        hasAutoSubmitted.current = false
                      }
                    }}
                  >
                    <InputOTPGroup>
                      {[0, 1, 2, 3, 4, 5].map((i) => (
                        <InputOTPSlot key={i} index={i} />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <DialogFooter className="w-full">
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              disabled={isSubmitting}
            >
              Back
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Spinner /> Verifying...
                </>
              ) : (
                "Verify code"
              )}
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </div>
  )
}
