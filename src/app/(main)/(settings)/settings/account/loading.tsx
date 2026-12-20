import { ACCOUNT_PAGE } from "../_components/settings-page-configs"
import {
  AccountSettingsSkeleton,
  SettingsSectionSkeleton,
} from "../_components/settings-skeletons"

export default function AccountLoadingPage() {
  return (
    <SettingsSectionSkeleton page={ACCOUNT_PAGE}>
      <AccountSettingsSkeleton />
    </SettingsSectionSkeleton>
  )
}
