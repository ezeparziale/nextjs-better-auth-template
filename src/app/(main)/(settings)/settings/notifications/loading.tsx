import { NOTIFICATIONS_PAGE } from "../_components/settings-page-configs"
import {
  NotificationsSettingsSkeleton,
  SettingsSectionSkeleton,
} from "../_components/settings-skeletons"

export default function NotificationsLoadingPage() {
  return (
    <SettingsSectionSkeleton page={NOTIFICATIONS_PAGE}>
      <NotificationsSettingsSkeleton />
    </SettingsSectionSkeleton>
  )
}
