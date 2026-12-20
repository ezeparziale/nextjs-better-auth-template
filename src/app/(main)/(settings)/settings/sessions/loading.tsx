import { SESSIONS_PAGE } from "../_components/settings-page-configs"
import {
  SessionsSettingsSkeleton,
  SettingsSectionSkeleton,
} from "../_components/settings-skeletons"

export default function SessionsLoadingPage() {
  return (
    <SettingsSectionSkeleton page={SESSIONS_PAGE}>
      <SessionsSettingsSkeleton />
    </SettingsSectionSkeleton>
  )
}
