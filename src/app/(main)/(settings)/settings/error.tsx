"use client"

import { SettingsErrorBoundary } from "./_components/settings-error-boundary"
import { SETTINGS_ERROR_PAGE } from "./_components/settings-page-configs"

export default function SettingsError(props: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  return (
    <SettingsErrorBoundary
      {...props}
      page={SETTINGS_ERROR_PAGE}
      backHref="/"
      backLabel="Back to home"
    />
  )
}
