import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { requireSession } from "@/lib/auth/guards"
import { getUserSettings } from "@/data/auth/get-user-settings"
import { TabsContent } from "@/components/ui/tabs"
import { PageShell } from "@/components/page-shell"
import { PROFILE_PAGE } from "../_components/settings-page-configs"
import AvatarForm from "./_components/avatar-form"
import BioForm from "./_components/bio-form"
import EmailCard from "./_components/email-card"
import JobDetailsForm from "./_components/job-details-form"
import NameForm from "./_components/name-form"
import PhoneForm from "./_components/phone-form"
import ProfileTabs from "./_components/profile-tabs"
import { isProfileTab } from "./_components/profile-tabs-config"
import SocialLinksForm from "./_components/social-links-form"

export const metadata: Metadata = PROFILE_PAGE.metadata

type SearchParams = Promise<{ tab?: string }>

export default async function ProfilePage(props: { searchParams: SearchParams }) {
  const session = await requireSession(PROFILE_PAGE.callbackUrl)

  const user = await getUserSettings(session.user.id)

  if (!user) return notFound()

  const searchParams = await props.searchParams
  const tab = isProfileTab(searchParams.tab) ? searchParams.tab : "profile"

  return (
    <PageShell page={PROFILE_PAGE} isSection>
      <ProfileTabs initialTab={tab}>
        <TabsContent value="profile" className="space-y-6">
          <NameForm user={user} />
          <AvatarForm />
          <EmailCard user={user} isPrimary />
          <BioForm user={user} />
          <PhoneForm user={user} />
        </TabsContent>
        <TabsContent value="social">
          <SocialLinksForm user={user} />
        </TabsContent>
        <TabsContent value="job">
          <JobDetailsForm user={user} />
        </TabsContent>
      </ProfileTabs>
    </PageShell>
  )
}
