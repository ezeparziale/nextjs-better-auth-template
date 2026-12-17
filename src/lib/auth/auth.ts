import { passkey } from "@better-auth/passkey"
import { betterAuth } from "better-auth"
import { prismaAdapter } from "better-auth/adapters/prisma"
import { createAuthMiddleware } from "better-auth/api"
import { admin, lastLoginMethod, twoFactor } from "better-auth/plugins"
import { db } from "../db"
import {
  sendNewLoginEmail,
  sendPasswordChangedEmail,
  sendResetPasswordEmail,
  sendVerificationEmail,
  sendWelcomeEmail,
} from "../email/send-email"
import { siteName } from "../site"
import { adminPlusPlugin } from "./admin-plus-plugin"
import { invitationPlugin } from "./invitation-plugin"
import { INVITATION_EXPIRES_IN_DAYS } from "./invitation-plugin/constants"
import {
  PERMISSION_KEY_ERROR_MESSAGE,
  PERMISSION_KEY_PATTERN,
  ROLE_KEY_ERROR_MESSAGE,
  ROLE_KEY_PATTERN,
} from "./rbac-patterns"
import { rbacPlugin } from "./rbac-plugin"
import { SYSTEM_PROTECTION_MODE } from "./rbac-plugin/system-protection"

// import "server-only"

export const SUPPORTED_OAUTH_PROVIDERS = ["credential", "google", "github"] as const
export type SupportedOAuthProvider = (typeof SUPPORTED_OAUTH_PROVIDERS)[number]

export const INVITATIONS_ENABLED =
  (process.env.INVITATIONS_ENABLED ?? "true") !== "false"

export const auth = betterAuth({
  appName: siteName,
  database: prismaAdapter(db, {
    provider: "postgresql",
    transaction: true,
  }),
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    storage: "database",
    customRules: {
      "/sign-in/email": {
        window: 60,
        max: 5,
      },
      "/sign-up/email": {
        window: 60,
        max: 3,
      },
      "/request-password-reset": {
        window: 60,
        max: 4,
      },
      "/two-factor/*": {
        window: 10,
        max: 3,
      },
    },
  },
  user: {
    deleteUser: {
      enabled: true,
    },
    additionalFields: {
      createdBy: {
        type: "string",
        required: false,
        fieldName: "created_by",
      },
      updatedBy: {
        type: "string",
        required: false,
        fieldName: "updated_by",
      },
      metadata: {
        type: "json",
        required: false,
        fieldName: "metadata",
      },
      bio: {
        type: "string",
        required: false,
        fieldName: "bio",
      },
      phone: {
        type: "string",
        required: false,
        fieldName: "phone",
      },
      websiteUrl: {
        type: "string",
        required: false,
        fieldName: "websiteUrl",
      },
      linkedinUrl: {
        type: "string",
        required: false,
        fieldName: "linkedinUrl",
      },
      githubUrl: {
        type: "string",
        required: false,
        fieldName: "githubUrl",
      },
      xUrl: {
        type: "string",
        required: false,
        fieldName: "xUrl",
      },
      jobTitle: {
        type: "string",
        required: false,
        fieldName: "jobTitle",
      },
      company: {
        type: "string",
        required: false,
        fieldName: "company",
      },
      department: {
        type: "string",
        required: false,
        fieldName: "department",
      },
      location: {
        type: "string",
        required: false,
        fieldName: "location",
      },
      notificationNewLoginEmail: {
        type: "boolean",
        required: false,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    sendResetPassword: async ({ user, token }) => {
      await sendResetPasswordEmail(user, token)
    },
    onPasswordReset: async ({ user }) => {
      await sendPasswordChangedEmail(user.email)
    },
  },
  emailVerification: {
    sendVerificationEmail: async ({ user, token }) => {
      await sendVerificationEmail(user, token)
    },
    afterEmailVerification: async (user) => {
      await sendWelcomeEmail(user)
    },
    autoSignInAfterVerification: true,
    sendOnSignUp: true,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
    github: {
      clientId: process.env.GITHUB_CLIENT_ID as string,
      clientSecret: process.env.GITHUB_CLIENT_SECRET as string,
    },
  },
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["credential", "google", "github"],
      allowDifferentEmails: false,
      updateUserInfoOnLink: false,
    },
  },
  plugins: [
    admin(),
    twoFactor(),
    passkey(),
    lastLoginMethod({
      storeInDatabase: true,
    }),
    rbacPlugin({
      minPermissionKeyLength: 5,
      permissionKeyPattern: PERMISSION_KEY_PATTERN,
      permissionKeyErrorMessage: PERMISSION_KEY_ERROR_MESSAGE,
      roleKeyPattern: ROLE_KEY_PATTERN,
      roleKeyErrorMessage: ROLE_KEY_ERROR_MESSAGE,
      seedPermissions: [
        {
          key: "user.read",
          name: "Read users",
          description: "Can view users.",
          isActive: true,
        },
        {
          key: "user.manage",
          name: "Manage users",
          description: "Can create, edit and remove users.",
          isActive: true,
        },
        {
          key: "settings.manage",
          name: "Manage settings",
          description: "Can update workspace settings.",
          isActive: true,
        },
      ],
      seedRoles: [
        {
          key: "admin",
          name: "Administrator",
          description: "Full access to the workspace.",
          isActive: true,
          permissions: ["user.read", "user.manage", "settings.manage"],
        },
        {
          key: "member",
          name: "Member",
          description: "Read-only access to users.",
          isActive: true,
          assignOnJoin: true,
          permissions: ["user.read"],
        },
      ],
      disabledEndpoints: [],
      systemProtectionMode: SYSTEM_PROTECTION_MODE,
    }),
    adminPlusPlugin(),
    ...(INVITATIONS_ENABLED
      ? [invitationPlugin({ expiresInDays: INVITATION_EXPIRES_IN_DAYS })]
      : []),
  ],
  databaseHooks: {
    user: {
      create: {
        before: async (user, ctx) => {
          let createdBy = null

          if (ctx?.path === "/callback/:id" || ctx?.path === "/sign-up/email") {
            createdBy = user.email
          } else {
            createdBy = ctx?.context.session?.user.email || null
          }

          return {
            data: {
              ...user,
              createdBy: createdBy,
              updatedBy: createdBy,
            },
          }
        },
        after: async (user) => {
          if (user.emailVerified) {
            await sendWelcomeEmail(user)
          }
        },
      },
      update: {
        before: async (user, ctx) => {
          if (ctx) {
            return {
              data: {
                ...user,
                updatedBy: ctx.context.session?.user.email || null,
              },
            }
          }
          return {
            data: {
              ...user,
            },
          }
        },
        after: async (user, ctx) => {
          if (
            ctx?.path === "/admin/update-user" &&
            ctx.body?.data?.emailVerified === true &&
            user.emailVerified
          ) {
            await sendWelcomeEmail(user)
          }
        },
      },
    },
  },
  hooks: {
    after: createAuthMiddleware(async (ctx) => {
      // Change password detected
      if (ctx.path.startsWith("/change-password")) {
        await sendPasswordChangedEmail(ctx)
      }

      // New login detected
      if (ctx.path.startsWith("/sign-in") || ctx.path.startsWith("/callback/:id")) {
        await sendNewLoginEmail(ctx)
      }
    }),
  },
  onAPIError: {
    errorURL: "/error",
  },
  disabledPaths: ["/error"],
  advanced: { database: { joins: true } },
})

export type Session = typeof auth.$Infer.Session
export type User = typeof auth.$Infer.Session.user
