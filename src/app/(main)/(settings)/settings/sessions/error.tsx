"use client"

import { SettingsErrorBoundary } from "../_components/settings-error-boundary"
import { SESSIONS_PAGE } from "../_components/settings-page-configs"

export default function SessionsError(props: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  return <SettingsErrorBoundary {...props} page={SESSIONS_PAGE} />
}
