import { Text } from "react-email"
import { siteName, siteUrl } from "../site"
import { EmailButton, EmailFallbackLink, EmailLayout } from "./components"

interface ResetPasswordEmailProps {
  appName: string
  name?: string
  resetLink?: string
}

export default function ResetPasswordEmail({
  appName,
  name = "there",
  resetLink = "https://example.com/reset",
}: ResetPasswordEmailProps) {
  return (
    <EmailLayout
      appName={appName}
      previewText={`Reset your ${appName} password`}
      heading={
        <>
          Reset your <strong>{appName}</strong> password
        </>
      }
      footer={
        <>
          If you didn&apos;t request a password reset, please ignore this email or
          contact support if you have concerns.
        </>
      }
    >
      <Text className="text-sm leading-6 text-black">Hello {name},</Text>
      <Text className="text-sm leading-6 text-black">
        We received a request to reset your password for your {appName} account. If you
        didn&apos;t make this request, you can safely ignore this email.
      </Text>
      <EmailButton href={resetLink}>Reset Password</EmailButton>
      <EmailFallbackLink url={resetLink} />
    </EmailLayout>
  )
}

ResetPasswordEmail.PreviewProps = {
  appName: siteName,
  name: "there",
  resetLink: `${siteUrl}/reset-password?token=preview-token`,
} as ResetPasswordEmailProps
