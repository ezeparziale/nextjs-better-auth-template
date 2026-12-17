import type { Metadata } from "next"
import { notFound } from "next/navigation"
import type { ReactNode } from "react"
import { emailConfig } from "@/lib/email/config"
import InvitationEmail from "@/lib/email/invitation"
import NewLoginEmail from "@/lib/email/new-login"
import PasswordChangedEmail from "@/lib/email/password-changed"
import { renderEmail } from "@/lib/email/render"
import ResetPasswordEmail from "@/lib/email/reset-password"
import VerifyEmail from "@/lib/email/verify-email"
import WelcomeEmail from "@/lib/email/welcome"
import { siteName, siteUrl } from "@/lib/site"

export const metadata: Metadata = {
  title: "Email previews",
}

const appName = siteName
const templates: Array<{
  name: string
  subject: string
  email: ReactNode
}> = [
  {
    name: "Welcome",
    subject: emailConfig.subjects.welcome,
    email: WelcomeEmail({
      appName,
      name: "Ana",
      loginLink: `${siteUrl}/login`,
    }),
  },
  {
    name: "Verify email",
    subject: emailConfig.subjects.verifyEmail,
    email: VerifyEmail({
      appName,
      name: "Ana",
      verifyLink: `${siteUrl}/verify-email?token=preview-token`,
    }),
  },
  {
    name: "Reset password",
    subject: emailConfig.subjects.resetPassword,
    email: ResetPasswordEmail({
      appName,
      name: "Ana",
      resetLink: `${siteUrl}/reset-password?token=preview-token`,
    }),
  },
  {
    name: "Password changed",
    subject: emailConfig.subjects.passwordChanged,
    email: PasswordChangedEmail({
      appName,
      userEmail: "user@nog.test",
      timestamp: "2026-01-01T00:00:00.000Z",
      secureAccountLink: `${siteUrl}/forgot-password`,
      browser: "Chrome",
      os: "macOS",
      location: "Local",
      ipAddress: "127.0.0.1",
    }),
  },
  {
    name: "New login",
    subject: emailConfig.subjects.newLogin,
    email: NewLoginEmail({
      appName,
      name: "Ana",
      browser: "Chrome",
      os: "macOS",
      location: "Local",
      ipAddress: "127.0.0.1",
      timestamp: "2026-01-01T00:00:00.000Z",
      secureAccountLink: `${siteUrl}/settings/sessions`,
    }),
  },
  {
    name: "Invitation",
    subject: emailConfig.subjects.invitation,
    email: InvitationEmail({
      appName,
      acceptUrl: `${siteUrl}/signup?invitation=preview-token`,
      expiresInDays: 30,
    }),
  },
]

export default async function DevEmailsPage() {
  if (process.env.NODE_ENV !== "development") notFound()

  const rendered = await Promise.all(
    templates.map(async (template) => ({
      ...template,
      ...(await renderEmail(template.email)),
    })),
  )

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-10 p-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">Email previews</h1>
        <p className="text-muted-foreground text-sm">
          Development-only preview of the {templates.length} transactional emails with
          fake data.
        </p>
      </header>
      {rendered.map(({ name, subject, html, text }) => (
        <section key={name} className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-medium">{name}</h2>
            <p className="text-muted-foreground text-sm">{subject}</p>
          </div>
          <iframe
            title={`${name} email preview`}
            srcDoc={html}
            className="bg-background h-[720px] w-full rounded-lg border"
          />
          <details className="rounded-lg border p-4">
            <summary className="cursor-pointer text-sm font-medium">Plain text</summary>
            <pre className="mt-4 text-sm whitespace-pre-wrap">{text}</pre>
          </details>
        </section>
      ))}
    </main>
  )
}
