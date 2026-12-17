"use server"

import { headers } from "next/headers"
import {
  APIError,
  AuthContext,
  BetterAuthOptions,
  MiddlewareContext,
  MiddlewareOptions,
  User,
} from "better-auth"
import nodemailer from "nodemailer"
import SMTPTransport from "nodemailer/lib/smtp-transport"
import { User as CustomUser } from "../auth/auth"
import { parseUserAgent } from "../parse-user-agent"
import { emailConfig } from "./config"
import InvitationEmail from "./invitation"
import NewLoginEmail from "./new-login"
import PasswordChangedEmail from "./password-changed"
import { renderEmail } from "./render"
import ResetPasswordEmail from "./reset-password"
import VerifyEmail from "./verify-email"
import WelcomeEmail from "./welcome"

export async function sendMail(
  to: string,
  subject: string,
  html: string,
  text: string,
) {
  const transporter = nodemailer.createTransport({
    host: process.env.MAIL_SERVER,
    port: process.env.MAIL_PORT,
    secureConnection: process.env.MAIL_USE_TLS,
    auth: {
      user: process.env.MAIL_USERNAME,
      pass: process.env.MAIL_PASSWORD,
    },
    tls: {
      rejectUnauthorized: false,
    },
  } as SMTPTransport.Options)

  const mailOptions = {
    from: emailConfig.from,
    to,
    subject,
    html,
    text,
  }

  try {
    await transporter.sendMail(mailOptions)
    return true
  } catch {
    return false
  }
}

type ExtendedMiddlewareContext = MiddlewareContext<
  MiddlewareOptions,
  AuthContext<BetterAuthOptions> & {
    returned?: unknown
    responseHeaders?: Headers
  }
>

export async function sendWelcomeEmail(user: User) {
  const loginLink = `${emailConfig.baseUrl}/login`
  const { html, text } = await renderEmail(
    WelcomeEmail({
      appName: emailConfig.appName,
      name: user.name,
      loginLink,
    }),
  )
  await sendMail(user.email, emailConfig.subjects.welcome, html, text)
}

export async function sendPasswordChangedEmail(
  userEmailOrCtx: string | ExtendedMiddlewareContext,
) {
  // Determinar el email y validar el contexto
  let userEmail: string
  let ipAddress = "Unknown"
  let userAgent = ""

  if (typeof userEmailOrCtx === "string") {
    userEmail = userEmailOrCtx
  } else {
    const ctx = userEmailOrCtx
    const returned = ctx.context.returned

    if (returned instanceof APIError) {
      return
    }

    if (!ctx.context.session) {
      return
    }

    userEmail = ctx.context.session.user.email
    ipAddress = ctx.context.session.session.ipAddress || "Unknown"
    userAgent = ctx.context.session.session.userAgent || ""
  }

  // Fallback to headers if IP/UA is missing or we only got userEmail
  if (ipAddress === "Unknown" || !userAgent) {
    try {
      const headerList = await headers()
      const ip =
        headerList.get("x-forwarded-for")?.split(",")[0].trim() ||
        headerList.get("x-real-ip")
      if (ip) {
        ipAddress = ip
      }
      const ua = headerList.get("user-agent")
      if (ua) {
        userAgent = ua
      }
    } catch (e) {
      console.error("Failed to read headers for password changed email:", e)
    }
  }

  const parsedUA = await parseUserAgent({
    ipAddress,
    userAgent,
  })

  const { html, text } = await renderEmail(
    PasswordChangedEmail({
      userEmail,
      timestamp: new Date().toISOString(),
      secureAccountLink: `${emailConfig.baseUrl}/forgot-password`,
      appName: emailConfig.appName,
      browser: parsedUA.browser,
      os: parsedUA.os,
      location: parsedUA.location,
      ipAddress: parsedUA.ipAddress,
    }),
  )

  await sendMail(userEmail, emailConfig.subjects.passwordChanged, html, text)
}
export async function sendNewLoginEmail(ctx: ExtendedMiddlewareContext) {
  const session = ctx.context.newSession?.session

  if (!session) return

  const user = (await ctx?.context.internalAdapter.findUserById(
    session.userId,
  )) as CustomUser | null

  if (user) {
    if (user.notificationNewLoginEmail === false) {
      return
    }

    const { browser, os, location, ipAddress } = await parseUserAgent(session)

    const { html, text } = await renderEmail(
      NewLoginEmail({
        appName: emailConfig.appName,
        name: user.name,
        browser,
        os,
        location,
        ipAddress,
        timestamp: new Date().toISOString(),
        secureAccountLink: `${emailConfig.baseUrl}/settings/sessions`,
      }),
    )
    await sendMail(user.email, emailConfig.subjects.newLogin, html, text)
  }
}

export async function sendVerificationEmail(user: User, token: string) {
  const verifyLink = `${emailConfig.baseUrl}/verify-email?token=${token}`
  const { html, text } = await renderEmail(
    VerifyEmail({
      appName: emailConfig.appName,
      name: user.name,
      verifyLink,
    }),
  )
  await sendMail(user.email, emailConfig.subjects.verifyEmail, html, text)
}

export async function sendResetPasswordEmail(user: User, token: string) {
  const resetLink = `${emailConfig.baseUrl}/reset-password?token=${token}`
  const { html, text } = await renderEmail(
    ResetPasswordEmail({
      appName: emailConfig.appName,
      name: user.name,
      resetLink,
    }),
  )
  await sendMail(user.email, emailConfig.subjects.resetPassword, html, text)
}

export async function sendInvitationEmail(params: {
  to: string
  token: string
  expiresInDays?: number
}) {
  const acceptUrl = `${emailConfig.baseUrl}/signup?invitation=${params.token}`
  const { html, text } = await renderEmail(
    InvitationEmail({
      appName: emailConfig.appName,
      acceptUrl,
      expiresInDays: params.expiresInDays ?? 30,
    }),
  )
  await sendMail(params.to, emailConfig.subjects.invitation, html, text)
}
