import type { Metadata } from "next"
import { requireSession } from "@/lib/auth/guards"
import { PageShell } from "@/components/page-shell"
import { NOTIFICATIONS_PAGE } from "../_components/settings-page-configs"
import NotificationsForm from "./_components/notifications-form"

export const metadata: Metadata = NOTIFICATIONS_PAGE.metadata

export default async function NotificationsPage() {
  const session = await requireSession(NOTIFICATIONS_PAGE.callbackUrl)

  return (
    <PageShell page={NOTIFICATIONS_PAGE} isSection>
      <NotificationsForm
        notificationNewLoginEmail={session.user.notificationNewLoginEmail ?? true}
      />
    </PageShell>
  )
}
