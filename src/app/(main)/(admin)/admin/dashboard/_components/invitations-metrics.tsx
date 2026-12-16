import { Suspense } from "react"
import { Ban, CheckCircle2, Clock, TimerOff, TrendingUp } from "lucide-react"
import { db } from "@/lib/db"
import { StatCard } from "./stat-card"
import { StatCardSkeleton } from "./stat-card-skeleton"

const METRICS_GRID_CLASS =
  "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
const METRICS_SKELETON_COUNT = 5

export function InvitationsMetricsSection() {
  return (
    <section aria-labelledby="invitations-metrics-heading" className="space-y-3">
      <div>
        <h2 id="invitations-metrics-heading" className="text-base font-semibold">
          Invitations
        </h2>
        <p className="text-muted-foreground text-sm">
          Status overview and acceptance rate of all invitations.
        </p>
      </div>
      <Suspense fallback={<InvitationsMetricsSkeleton />}>
        <InvitationsMetricsCards />
      </Suspense>
    </section>
  )
}

export function InvitationsMetricsSkeleton() {
  return (
    <div className={METRICS_GRID_CLASS} aria-hidden="true">
      {Array.from({ length: METRICS_SKELETON_COUNT }).map((_, index) => (
        <StatCardSkeleton key={index} />
      ))}
    </div>
  )
}

async function InvitationsMetricsCards() {
  const now = new Date()

  const [statusCounts, expiredPending] = await Promise.all([
    db.invitation.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    db.invitation.count({
      where: { status: "pending", expiresAt: { lte: now } },
    }),
  ])

  const counts = new Map(statusCounts.map((row) => [row.status, row._count._all]))
  const pending = Math.max((counts.get("pending") ?? 0) - expiredPending, 0)
  const accepted = counts.get("accepted") ?? 0
  const revoked = counts.get("revoked") ?? 0
  const expired = (counts.get("expired") ?? 0) + expiredPending
  const total = pending + accepted + revoked + expired
  const conversionRate = total === 0 ? 0 : Math.round((accepted / total) * 100)

  return (
    <div className={METRICS_GRID_CLASS}>
      <StatCard
        label="Pending"
        value={pending}
        hint="Awaiting acceptance"
        icon={Clock}
        iconClassName="bg-amber-500/15 text-amber-500"
      />
      <StatCard
        label="Accepted"
        value={accepted}
        hint="Invitations accepted"
        icon={CheckCircle2}
        iconClassName="bg-emerald-500/15 text-emerald-500"
      />
      <StatCard
        label="Revoked"
        value={revoked}
        hint="Revoked before acceptance"
        icon={Ban}
        iconClassName="bg-red-500/15 text-red-500"
      />
      <StatCard
        label="Expired"
        value={expired}
        hint="Expired without acceptance"
        icon={TimerOff}
        iconClassName="bg-slate-500/15 text-slate-500"
      />
      <StatCard
        label="Conversion Rate"
        value={`${conversionRate}%`}
        hint={
          total === 0 ? "No invitations yet" : `${accepted} accepted of ${total} total`
        }
        icon={TrendingUp}
        iconClassName="bg-blue-500/15 text-blue-500"
      />
    </div>
  )
}
