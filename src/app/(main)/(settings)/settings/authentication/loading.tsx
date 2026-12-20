import { AUTHENTICATION_PAGE } from "../_components/settings-page-configs"
import { SettingsSectionSkeleton } from "../_components/settings-skeletons"
import ProvidersListSkeleton from "./_components/providers-list-skeleton"

export default function AuthenticationLoadingPage() {
  return (
    <SettingsSectionSkeleton page={AUTHENTICATION_PAGE}>
      <ProvidersListSkeleton />
    </SettingsSectionSkeleton>
  )
}
