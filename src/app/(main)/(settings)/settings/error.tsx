"use client"

import Link from "next/link"
import { useEffect } from "react"
import { CircleAlertIcon } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { PageShell } from "@/components/page-shell"
import { SETTINGS_ERROR_PAGE } from "./_components/settings-page-configs"

export default function SettingsError({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <PageShell page={SETTINGS_ERROR_PAGE} isSection>
      <Alert variant="destructive">
        <CircleAlertIcon aria-hidden="true" />
        <AlertTitle>We couldn&apos;t load this section</AlertTitle>
        <AlertDescription>
          Something went wrong while loading your settings. You can try again.
        </AlertDescription>
      </Alert>
      <div className="flex flex-wrap gap-2">
        <Button onClick={retry}>Try again</Button>
        <Button variant="outline" asChild>
          <Link href="/">Back to home</Link>
        </Button>
      </div>
    </PageShell>
  )
}
