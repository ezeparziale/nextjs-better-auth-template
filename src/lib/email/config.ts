import { siteName, siteUrl } from "../site"

export const emailConfig = {
  appName: siteName,
  baseUrl: siteUrl,
  from: process.env.MAIL_USERNAME,
  subjects: {
    welcome: `Welcome to ${siteName}`,
    verifyEmail: "Verify your email",
    resetPassword: "Reset your password",
    passwordChanged: "Password changed",
    newLogin: "New login detected",
    invitation: "Your invitation",
  },
} as const
