import type { Metadata } from "next"
import { headers } from "next/headers"
import { auth } from "@/lib/auth/auth"
import { requireSession } from "@/lib/auth/guards"
import { PageShell } from "@/components/page-shell"
import { ACCOUNT_PAGE } from "../_components/settings-page-configs"
import { CreatePasswordForm } from "./_components/create-password-form"
import { DeleteAccountForm } from "./_components/delete-account-form"
import PasskeyManagement from "./_components/passkey-management"
import TwoFactorAuth from "./_components/two-factor-auth"
import { UpdatePasswordForm } from "./_components/update-password-form"

export const metadata: Metadata = ACCOUNT_PAGE.metadata

export default async function AccountPage() {
  const session = await requireSession(ACCOUNT_PAGE.callbackUrl)

  const requestHeaders = await headers()
  const [passKeys, accounts] = await Promise.all([
    auth.api.listPasskeys({ headers: requestHeaders }),
    auth.api.listUserAccounts({ headers: requestHeaders }),
  ])
  const hasPasswordAccount = accounts.some(
    (account) => account.providerId === "credential",
  )

  return (
    <PageShell page={ACCOUNT_PAGE} isSection>
      {hasPasswordAccount ? (
        <UpdatePasswordForm />
      ) : (
        <CreatePasswordForm email={session.user.email} />
      )}
      <TwoFactorAuth
        isEnabled={session.user.twoFactorEnabled ?? false}
        hasPasswordAccount={hasPasswordAccount}
      />
      <PasskeyManagement passKeys={passKeys} hasPasswordAccount={hasPasswordAccount} />
      <DeleteAccountForm
        userEmail={session.user.email}
        hasPasswordAccount={hasPasswordAccount}
      />
    </PageShell>
  )
}
