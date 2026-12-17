import { Text } from "react-email"
import { siteName, siteUrl } from "../site"
import { EmailButton, EmailFallbackLink, EmailLayout } from "./components"

interface InvitationEmailProps {
  appName: string
  acceptUrl?: string
  expiresInDays?: number
}

export default function InvitationEmail({
  appName,
  acceptUrl = "https://example.com/signup",
  expiresInDays = 30,
}: InvitationEmailProps) {
  return (
    <EmailLayout
      appName={appName}
      previewText={`Your invitation to join ${appName}`}
      heading={
        <>
          Your invitation to join <strong>{appName}</strong>
        </>
      }
      footer={
        <>
          You&apos;re receiving this email because you were invited to join {appName}.
        </>
      }
    >
      <Text className="text-sm leading-6 text-black">
        You have been invited to join {appName}.
      </Text>
      <Text className="text-sm leading-6 text-gray-500">
        This invitation will expire in {expiresInDays} days.
      </Text>
      <EmailButton href={acceptUrl}>Accept invitation</EmailButton>
      <EmailFallbackLink url={acceptUrl} />
    </EmailLayout>
  )
}

InvitationEmail.PreviewProps = {
  appName: siteName,
  acceptUrl: `${siteUrl}/signup?invitation=preview-token`,
  expiresInDays: 30,
} as InvitationEmailProps
