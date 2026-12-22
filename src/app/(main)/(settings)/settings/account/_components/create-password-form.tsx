"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { authClient } from "@/lib/auth/auth-client"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"

const RESEND_COOLDOWN_SECONDS = 30
const RATE_LIMIT_COOLDOWN_SECONDS = 60

export function CreatePasswordForm({ email }: { email: string }) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [cooldownSeconds, setCooldownSeconds] = useState(0)

  useEffect(() => {
    if (cooldownSeconds <= 0) return

    const timeoutId = window.setTimeout(() => {
      setCooldownSeconds((seconds) => seconds - 1)
    }, 1000)

    return () => window.clearTimeout(timeoutId)
  }, [cooldownSeconds])

  async function handleCreatePasswordReset() {
    setIsLoading(true)
    try {
      const { error } = await authClient.requestPasswordReset({
        email,
        redirectTo: "/auth/reset-password",
      })

      if (error) {
        if (error.status === 429) {
          setCooldownSeconds(RATE_LIMIT_COOLDOWN_SECONDS)
          toast.error("Too many requests. Please wait before trying again.")
          return
        }

        toast.error(error.message || "Could not send the password setup email.")
        return
      }

      toast.success("Password setup email sent. Check your inbox.")
      setCooldownSeconds(RESEND_COOLDOWN_SECONDS)
      router.refresh()
    } catch {
      toast.error("Could not send the password setup email.")
    } finally {
      setIsLoading(false)
    }
  }

  const isCooldownActive = cooldownSeconds > 0

  return (
    <Card className="pb-0">
      <CardHeader>
        <CardTitle>Create password</CardTitle>
        <CardDescription>
          We&apos;ll send you a secure link to set a password for this account.
        </CardDescription>
      </CardHeader>
      <CardFooter className="bg-sidebar flex items-center justify-end rounded-b-xl border-t py-4!">
        <Button
          type="button"
          onClick={handleCreatePasswordReset}
          disabled={isLoading || isCooldownActive}
          size="sm"
          aria-busy={isLoading}
        >
          {isLoading ? <Spinner /> : null}
          {isLoading
            ? "Sending email..."
            : isCooldownActive
              ? `Resend in ${cooldownSeconds}s`
              : "Send setup email"}
        </Button>
      </CardFooter>
    </Card>
  )
}
