import type { ReactNode } from "react"
import { describe, expect, it } from "vitest"
import { siteName, siteUrl } from "../site"
import { emailConfig } from "./config"
import InvitationEmail from "./invitation"
import NewLoginEmail from "./new-login"
import PasswordChangedEmail from "./password-changed"
import { renderEmail } from "./render"
import ResetPasswordEmail from "./reset-password"
import VerifyEmail from "./verify-email"
import WelcomeEmail from "./welcome"

const appName = siteName
const fallbackLabel = "Or copy and paste this URL into your browser:"

const templates: Array<{
  name: string
  subject: string
  previewText: string
  url: string
  node: ReactNode
}> = [
  {
    name: "Welcome",
    subject: emailConfig.subjects.welcome,
    previewText: `Welcome to ${appName}`,
    url: `${siteUrl}/login`,
    node: WelcomeEmail({
      appName,
      name: "Ana",
      loginLink: `${siteUrl}/login`,
    }),
  },
  {
    name: "Verify email",
    subject: emailConfig.subjects.verifyEmail,
    previewText: `Verify your ${appName} email address`,
    url: `${siteUrl}/verify-email?token=preview-token`,
    node: VerifyEmail({
      appName,
      name: "Ana",
      verifyLink: `${siteUrl}/verify-email?token=preview-token`,
    }),
  },
  {
    name: "Reset password",
    subject: emailConfig.subjects.resetPassword,
    previewText: `Reset your ${appName} password`,
    url: `${siteUrl}/reset-password?token=preview-token`,
    node: ResetPasswordEmail({
      appName,
      name: "Ana",
      resetLink: `${siteUrl}/reset-password?token=preview-token`,
    }),
  },
  {
    name: "Password changed",
    subject: emailConfig.subjects.passwordChanged,
    previewText: `Your ${appName} password was changed`,
    url: `${siteUrl}/forgot-password`,
    node: PasswordChangedEmail({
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
    previewText: `New login detected on your ${appName} account`,
    url: `${siteUrl}/settings/sessions`,
    node: NewLoginEmail({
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
    previewText: `Your invitation to join ${appName}`,
    url: `${siteUrl}/signup?invitation=preview-token`,
    node: InvitationEmail({
      appName,
      acceptUrl: `${siteUrl}/signup?invitation=preview-token`,
      expiresInDays: 30,
    }),
  },
]

describe("email templates", () => {
  it("uses the expected subjects and previews", () => {
    expect(emailConfig.subjects).toEqual({
      welcome: `Welcome to ${appName}`,
      verifyEmail: `Verify your ${appName} email`,
      resetPassword: `Reset your ${appName} password`,
      passwordChanged: `Your ${appName} password was changed`,
      newLogin: `New login to your ${appName} account`,
      invitation: `You're invited to join ${appName}`,
    })
  })

  it.each(templates)(
    "$name renders HTML with brand, preview and visible fallback URL",
    async ({ subject, previewText, url, node }) => {
      expect(subject).toBeTruthy()
      const { html } = await renderEmail(node)

      expect(html).toContain(appName)
      expect(html).toContain(previewText)
      expect(html).toContain(fallbackLabel)
      expect(html).toContain(url)
      expect(html).not.toContain("example.com")
      expect(html).not.toContain("Your app")
    },
  )

  it.each(templates)(
    "$name renders plain text with the full URL",
    async ({ url, node }) => {
      const { text } = await renderEmail(node)

      expect(text).toContain(appName)
      expect(text).toContain(fallbackLabel)
      expect(text).toContain(url)
      expect(text).not.toContain("example.com")
      expect(text).not.toContain("Your app")
    },
  )
})
