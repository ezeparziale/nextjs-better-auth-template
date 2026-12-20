import type { Metadata } from "next"
import { headers } from "next/headers"
import { auth } from "@/lib/auth/auth"
import { requireSession } from "@/lib/auth/guards"
import { PageShell } from "@/components/page-shell"
import { SESSIONS_PAGE } from "../_components/settings-page-configs"
import { SessionsList } from "./_components/sessions-list"

export const metadata: Metadata = SESSIONS_PAGE.metadata

export default async function SessionsPage() {
  const session = await requireSession(SESSIONS_PAGE.callbackUrl)

  const sessions = await auth.api.listSessions({
    headers: await headers(),
  })

  return (
    <PageShell page={SESSIONS_PAGE} isSection>
      <SessionsList currentSessionToken={session.session.token} sessions={sessions} />
    </PageShell>
  )
}
