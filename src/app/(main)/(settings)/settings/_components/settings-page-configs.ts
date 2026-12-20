import { definePage } from "@/lib/define-page"

export const PROFILE_PAGE = definePage({
  title: "Profile",
  description: "Update your profile information",
  callbackUrl: "/settings/profile",
})

export const SESSIONS_PAGE = definePage({
  title: "Sessions",
  description: "Manage and view your active sessions",
  callbackUrl: "/settings/sessions",
})

export const AUTHENTICATION_PAGE = definePage({
  title: "Authentication",
  description: "Manage your authentication settings.",
  callbackUrl: "/settings/authentication",
})

export const NOTIFICATIONS_PAGE = definePage({
  title: "Notifications",
  description: "Manage your notification preferences",
  callbackUrl: "/settings/notifications",
})

export const ACCOUNT_PAGE = definePage({
  title: "Account",
  description: "Manage your account settings",
  callbackUrl: "/settings/account",
})

export const SETTINGS_ERROR_PAGE = definePage({
  title: "Something went wrong",
  description: "We couldn't load this part of your settings.",
})
