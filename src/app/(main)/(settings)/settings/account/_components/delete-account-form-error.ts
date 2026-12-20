type DeleteAccountError = {
  code?: string
  message?: string
}

export type DeleteAccountErrorHandling = {
  field?: "password"
  message: string
}

/**
 * Maps Better Auth's delete-user errors to the form feedback the user can act on.
 * Unknown codes keep the server message (falling back to a generic one).
 */
export function handleDeleteAccountError(
  error: DeleteAccountError,
  hasPasswordAccount: boolean,
): DeleteAccountErrorHandling {
  switch (error.code) {
    case "INVALID_PASSWORD":
      return {
        field: "password",
        message: error.message || "Invalid password",
      }
    case "SESSION_EXPIRED":
      return {
        message: hasPasswordAccount
          ? "Your session is no longer fresh. Sign in again or enter your password to continue."
          : "Your session is no longer fresh. Sign in again to continue.",
      }
    case "CREDENTIAL_ACCOUNT_NOT_FOUND":
      return {
        field: "password",
        message:
          "You don't have a password for this account. Create one to confirm the deletion.",
      }
    default:
      return { message: error.message || "Failed to delete account" }
  }
}
