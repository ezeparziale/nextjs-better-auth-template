import { PROFILE_PAGE } from "../_components/settings-page-configs"
import {
  ProfileSettingsSkeleton,
  SettingsSectionSkeleton,
} from "../_components/settings-skeletons"

export default function ProfileLoadingPage() {
  return (
    <SettingsSectionSkeleton page={PROFILE_PAGE}>
      <ProfileSettingsSkeleton />
    </SettingsSectionSkeleton>
  )
}
