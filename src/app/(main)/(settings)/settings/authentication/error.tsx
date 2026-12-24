"use client"

import { SettingsErrorBoundary } from "../_components/settings-error-boundary"
import { AUTHENTICATION_PAGE } from "../_components/settings-page-configs"

export default function AuthenticationError(props: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  return <SettingsErrorBoundary {...props} page={AUTHENTICATION_PAGE} />
}
