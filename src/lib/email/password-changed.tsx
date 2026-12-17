import { Text } from "react-email"
import { siteName, siteUrl } from "../site"
import {
  EmailButton,
  EmailFallbackLink,
  EmailLayout,
  EmailSecurityDetails,
} from "./components"

interface PasswordChangedEmailProps {
  userEmail: string
  timestamp?: string | null
  secureAccountLink: string
  appName: string
  browser?: string | null
  os?: string | null
  location?: string | null
  ipAddress?: string | null
}

export default function PasswordChangedEmail({
  userEmail,
  timestamp,
  secureAccountLink,
  appName,
  browser,
  os,
  location,
  ipAddress,
}: PasswordChangedEmailProps) {
  return (
    <EmailLayout
      appName={appName}
      previewText={`Your ${appName} password was changed`}
      heading={
        <>
          Your <strong>{appName}</strong> password was changed
        </>
      }
      footer="This is an automated security alert. If you don't recognize this activity, please secure your account immediately."
    >
      <Text className="text-sm leading-6 text-black">
        The password for your {appName} account (
        <span className="font-semibold text-black">{userEmail}</span>) was changed
        successfully.
      </Text>
      <EmailSecurityDetails
        title="Change details"
        browser={browser}
        os={os}
        location={location}
        ipAddress={ipAddress}
        timestamp={timestamp}
      />
      <Text className="text-sm leading-6 text-black">
        If you made this change, you can safely ignore this email. Your account is
        secure.
      </Text>
      <EmailButton href={secureAccountLink}>I didn&apos;t make this change</EmailButton>
      <EmailFallbackLink url={secureAccountLink} />
    </EmailLayout>
  )
}

PasswordChangedEmail.PreviewProps = {
  appName: siteName,
  userEmail: "user@nog.test",
  timestamp: "2026-01-01T00:00:00.000Z",
  secureAccountLink: `${siteUrl}/forgot-password`,
  browser: "Chrome",
  os: "macOS",
  location: "Local",
  ipAddress: "127.0.0.1",
} as PasswordChangedEmailProps
