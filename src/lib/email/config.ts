import { siteName, siteUrl } from "../site"

export const emailConfig = {
  appName: siteName,
  baseUrl: siteUrl,
  from: process.env.MAIL_USERNAME,
  subjects: {
    welcome: `Welcome to ${siteName}`,
    verifyEmail: `Verify your ${siteName} email`,
    resetPassword: `Reset your ${siteName} password`,
    passwordChanged: `Your ${siteName} password was changed`,
    newLogin: `New login to your ${siteName} account`,
    invitation: `You're invited to join ${siteName}`,
  },
} as const
