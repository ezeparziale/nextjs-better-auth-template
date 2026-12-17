import { Text } from "react-email"
import { siteName, siteUrl } from "../site"
import { EmailButton, EmailFallbackLink, EmailLayout } from "./components"

interface VerifyEmailProps {
  appName: string
  name?: string
  verifyLink?: string
}

export default function VerifyEmail({
  appName,
  name = "there",
  verifyLink = "https://example.com/verify",
}: VerifyEmailProps) {
  return (
    <EmailLayout
      appName={appName}
      previewText={`Verify your ${appName} email address`}
      heading={
        <>
          Verify your <strong>{appName}</strong> email
        </>
      }
      footer={
        <>
          If you didn&apos;t create an account with {appName}, you can safely ignore
          this email. This verification link will expire in 24 hours.
        </>
      }
    >
      <Text className="text-sm leading-6 text-black">Hello {name},</Text>
      <Text className="text-sm leading-6 text-black">
        Thanks for starting the registration process with {appName}. Please click the
        button below to verify your email address and complete your account setup.
      </Text>
      <EmailButton href={verifyLink}>Verify email address</EmailButton>
      <EmailFallbackLink url={verifyLink} />
    </EmailLayout>
  )
}

VerifyEmail.PreviewProps = {
  appName: siteName,
  name: "there",
  verifyLink: `${siteUrl}/verify-email?token=preview-token`,
} as VerifyEmailProps
