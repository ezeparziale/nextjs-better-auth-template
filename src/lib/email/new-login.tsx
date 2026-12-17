import { Section, Text } from "react-email"
import { siteName, siteUrl } from "../site"
import { EmailButton, EmailFallbackLink, EmailLayout } from "./components"

interface NewLoginEmailProps {
  appName: string
  name: string
  browser: string
  os: string
  location: string
  ipAddress: string
  timestamp: string
  secureAccountLink: string
}

export default function NewLoginEmail({
  appName,
  name,
  browser,
  os,
  location,
  ipAddress,
  timestamp,
  secureAccountLink,
}: NewLoginEmailProps) {
  return (
    <EmailLayout
      appName={appName}
      previewText={`New login detected on your ${appName} account`}
      heading={
        <>
          New login detected on your <strong>{appName}</strong> account
        </>
      }
      footer={
        <>
          This is an automated security alert. If you have any concerns about your
          account security, please contact our support team immediately.
        </>
      }
    >
      <Text className="text-sm leading-6 text-black">Hello {name},</Text>
      <Text className="text-sm leading-6 text-black">
        We detected a new login to your {appName} account. If this was you, you can
        safely ignore this email.
      </Text>
      <Section className="my-6 rounded-md bg-gray-50 p-4">
        <Text className="m-0 mb-2 text-xs font-semibold text-gray-700">
          Login Details:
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
        If you don&apos;t recognize this activity, please secure your account
        immediately.
      </Text>
      <EmailButton href={secureAccountLink}>Secure My Account</EmailButton>
      <EmailFallbackLink url={secureAccountLink} />
    </EmailLayout>
  )
}

NewLoginEmail.PreviewProps = {
  appName: siteName,
  name: "there",
  browser: "Chrome",
  os: "macOS",
  location: "Local",
  ipAddress: "127.0.0.1",
  timestamp: "2026-01-01T00:00:00.000Z",
  secureAccountLink: `${siteUrl}/settings/sessions`,
} as NewLoginEmailProps
