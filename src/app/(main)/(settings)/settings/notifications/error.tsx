"use client"

import { SettingsErrorBoundary } from "../_components/settings-error-boundary"
import { NOTIFICATIONS_PAGE } from "../_components/settings-page-configs"

export default function NotificationsError(props: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  return <SettingsErrorBoundary {...props} page={NOTIFICATIONS_PAGE} />
}
