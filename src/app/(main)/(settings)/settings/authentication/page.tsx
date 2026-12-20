import type { Metadata } from "next"
import { headers } from "next/headers"
import { Suspense } from "react"
import { auth } from "@/lib/auth/auth"
import { requireSession } from "@/lib/auth/guards"
import { PageShell } from "@/components/page-shell"
import { AUTHENTICATION_PAGE } from "../_components/settings-page-configs"
import ProvidersList from "./_components/providers-list"
import ProvidersListSkeleton from "./_components/providers-list-skeleton"

export const metadata: Metadata = AUTHENTICATION_PAGE.metadata

export default async function Authentication() {
  await requireSession(AUTHENTICATION_PAGE.callbackUrl)

  const accounts = await auth.api.listUserAccounts({ headers: await headers() })

  return (
    <PageShell page={AUTHENTICATION_PAGE} isSection>
      <Suspense fallback={<ProvidersListSkeleton />}>
        <ProvidersList accounts={accounts} />
      </Suspense>
    </PageShell>
  )
}
