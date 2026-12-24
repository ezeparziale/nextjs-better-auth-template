"use client"

import Link from "next/link"
import { useEffect } from "react"
import { CircleAlertIcon } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { PageShell } from "@/components/page-shell"

interface SettingsErrorBoundaryProps {
  error: Error & { digest?: string }
  retry: () => void
  page: { title: string; description?: string }
  backHref?: string
  backLabel?: string
}

export function SettingsErrorBoundary({
  error,
  retry,
  page,
  backHref = "/settings/profile",
  backLabel = "Back to settings",
}: SettingsErrorBoundaryProps) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <PageShell page={page} isSection>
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
          <Link href={backHref}>{backLabel}</Link>
        </Button>
      </div>
    </PageShell>
  )
}
