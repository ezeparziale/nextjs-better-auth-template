import type { Metadata } from "next"
import { headers } from "next/headers"
import { Suspense } from "react"
import { auth } from "@/lib/auth/auth"
import { requireSession } from "@/lib/auth/guards"
import { parseUserAgentInfo } from "@/lib/parse-user-agent"
import { Skeleton } from "@/components/ui/skeleton"
import { PageShell } from "@/components/page-shell"
import { SESSIONS_PAGE } from "../_components/settings-page-configs"
import { SessionLocation } from "./_components/session-location"
import type { SessionListItem } from "./_components/session-types"
import { SessionsList } from "./_components/sessions-list"

export const metadata: Metadata = SESSIONS_PAGE.metadata

function SessionLocationFallback() {
  return (
    <Skeleton className="inline-block h-3 w-28 align-middle motion-reduce:animate-none" />
  )
}

export default async function SessionsPage() {
  const session = await requireSession(SESSIONS_PAGE.callbackUrl)

  const sessions = await auth.api.listSessions({
    headers: await headers(),
  })

  const items: SessionListItem[] = sessions.map((item) => {
    const info = parseUserAgentInfo(item.userAgent)

    return {
      session: item,
      deviceType: info.deviceType,
      deviceDescription: info.deviceDescription,
      locationSlot: (
        <Suspense fallback={<SessionLocationFallback />}>
          <SessionLocation ipAddress={item.ipAddress} />
        </Suspense>
      ),
    }
  })

  return (
    <PageShell page={SESSIONS_PAGE} isSection>
      <SessionsList currentSessionToken={session.session.token} sessions={items} />
    </PageShell>
  )
}
