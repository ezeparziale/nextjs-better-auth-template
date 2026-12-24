"use client"

import { SettingsErrorBoundary } from "../_components/settings-error-boundary"
import { PROFILE_PAGE } from "../_components/settings-page-configs"

export default function ProfileError(props: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  return <SettingsErrorBoundary {...props} page={PROFILE_PAGE} />
}
