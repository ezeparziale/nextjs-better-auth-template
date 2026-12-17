import { Section, Text } from "react-email"
import { siteName, siteUrl } from "../site"
import { EmailButton, EmailFallbackLink, EmailLayout } from "./components"

interface PasswordChangedEmailProps {
  userEmail: string
  timestamp: string
  secureAccountLink: string
  appName: string
  browser: string
  os: string
  location: string
  ipAddress: string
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
      previewText="Your password has been changed"
      heading={
        <>
          Password changed on your <strong>{appName}</strong> account
        </>
      }
      footer="This is an automated security alert. If you don't recognize this activity, please secure your account immediately."
    >
      <Text className="text-sm leading-6 text-black">
        The password for your {appName} account (
        <span className="font-semibold text-black">{userEmail}</span>) has been changed
        successfully.
      </Text>
      <Section className="my-6 rounded-md bg-gray-50 p-4">
        <Text className="m-0 mb-2 text-xs font-semibold text-gray-700">
          Change Details:
        </Text>
        <Text className="m-0 mb-1 text-sm text-gray-800">
          <strong>Browser:</strong> {browser}
        </Text>
        <Text className="m-0 mb-1 text-sm text-gray-800">
          <strong>Operating System:</strong> {os}
        </Text>
        <Text className="m-0 mb-1 text-sm text-gray-800">
          <strong>Location:</strong> {location}
        </Text>
        <Text className="m-0 mb-1 text-sm text-gray-800">
          <strong>IP Address:</strong> {ipAddress}
        </Text>
        <Text className="m-0 text-sm text-gray-800">
          <strong>Time:</strong> {timestamp}
        </Text>
      </Section>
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
