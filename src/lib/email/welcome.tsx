import { Text } from "react-email"
import { siteName, siteUrl } from "../site"
import { EmailButton, EmailFallbackLink, EmailLayout } from "./components"

interface WelcomeEmailProps {
  appName: string
  name?: string
  loginLink?: string
}

export default function WelcomeEmail({
  appName,
  name = "there",
  loginLink = "https://example.com/login",
}: WelcomeEmailProps) {
  return (
    <EmailLayout
      appName={appName}
      previewText={`Welcome to ${appName}!`}
      heading={
        <>
          Welcome to <strong>{appName}</strong>!
        </>
      }
      footer={
        <>
          You&apos;re receiving this email because you created an account at {appName}.
        </>
      }
    >
      <Text className="text-sm leading-6 text-black">Hello {name},</Text>
      <Text className="text-sm leading-6 text-black">
        Thank you for joining {appName}! We&apos;re excited to have you on board. Your
        account has been successfully created and you&apos;re ready to get started.
      </Text>
      <EmailButton href={loginLink}>Get Started</EmailButton>
      <EmailFallbackLink url={loginLink} />
    </EmailLayout>
  )
}

WelcomeEmail.PreviewProps = {
  appName: siteName,
  name: "there",
  loginLink: `${siteUrl}/login`,
} as WelcomeEmailProps
