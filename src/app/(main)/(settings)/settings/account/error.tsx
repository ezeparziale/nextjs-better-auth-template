"use client"

import { SettingsErrorBoundary } from "../_components/settings-error-boundary"
import { ACCOUNT_PAGE } from "../_components/settings-page-configs"

export default function AccountError(props: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  return <SettingsErrorBoundary {...props} page={ACCOUNT_PAGE} />
}
