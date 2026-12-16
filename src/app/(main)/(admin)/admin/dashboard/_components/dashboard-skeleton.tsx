import { Skeleton } from "@/components/ui/skeleton"
import { ChartCardSkeleton } from "./chart-card-skeleton"
import { InvitationsMetricsSkeleton } from "./invitations-metrics"
import { StatCardSkeleton } from "./stat-card-skeleton"

export function DashboardSkeleton({
  invitationsEnabled,
}: {
  invitationsEnabled: boolean
}) {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <StatCardSkeleton key={index} />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
        <ChartCardSkeleton className="lg:col-span-4" bars />
        <ChartCardSkeleton className="lg:col-span-3" />
      </div>
      {invitationsEnabled && (
        <div className="space-y-3" aria-hidden="true">
          <div className="space-y-2">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-4 w-72" />
          </div>
          <InvitationsMetricsSkeleton />
        </div>
      )}
    </>
  )
}
