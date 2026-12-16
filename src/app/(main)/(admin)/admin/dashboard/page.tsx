import type { Metadata } from "next"
import { Suspense } from "react"
import { INVITATIONS_ENABLED } from "@/lib/auth/auth"
import { requireAdmin } from "@/lib/auth/guards"
import { definePage } from "@/lib/define-page"
import { PageShell } from "@/components/page-shell"
import { ActiveNowCard } from "./_components/active-now-card"
import { ActivityCard } from "./_components/activity-card"
import { ChartCardSkeleton } from "./_components/chart-card-skeleton"
import { DashboardSkeleton } from "./_components/dashboard-skeleton"
import { InvitationsMetricsSection } from "./_components/invitations-metrics"
import { NewThisMonthCard } from "./_components/new-this-month-card"
import { RolesCard } from "./_components/roles-card"
import { SignupsCard } from "./_components/signups-card"
import { StatCardSkeleton } from "./_components/stat-card-skeleton"
import { TotalUsersCard } from "./_components/total-users-card"

const PAGE = definePage({
  title: "Dashboard",
  description: "Admin dashboard.",
  callbackUrl: "/admin/dashboard",
})

export const metadata: Metadata = PAGE.metadata

export default function DashboardAdminPage() {
  return (
    <PageShell page={PAGE} divider>
      <Suspense
        fallback={<DashboardSkeleton invitationsEnabled={INVITATIONS_ENABLED} />}
      >
        <DashboardContent />
      </Suspense>
    </PageShell>
  )
}

async function DashboardContent() {
  await requireAdmin(PAGE.callbackUrl)

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Suspense fallback={<StatCardSkeleton />}>
          <TotalUsersCard />
        </Suspense>
        <Suspense fallback={<StatCardSkeleton />}>
          <ActiveNowCard />
        </Suspense>
        <Suspense fallback={<StatCardSkeleton />}>
          <NewThisMonthCard />
        </Suspense>
        <Suspense fallback={<StatCardSkeleton />}>
          <RolesCard />
        </Suspense>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
        <Suspense fallback={<ChartCardSkeleton className="lg:col-span-4" bars />}>
          <SignupsCard />
        </Suspense>
        <Suspense fallback={<ChartCardSkeleton className="lg:col-span-3" />}>
          <ActivityCard />
        </Suspense>
      </div>
      {INVITATIONS_ENABLED && <InvitationsMetricsSection />}
    </>
  )
}
