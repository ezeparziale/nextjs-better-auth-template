import { describe, expect, it } from "vitest"
import { handleDeleteAccountError } from "./delete-account-form-error"

describe("handleDeleteAccountError", () => {
  it("points an invalid password to the password field", () => {
    expect(
      handleDeleteAccountError(
        {
          code: "INVALID_PASSWORD",
          message: "Invalid password",
        },
        true,
      ),
    ).toEqual({ field: "password", message: "Invalid password" })
  })

  it("explains how to recover from a stale session with a password", () => {
    expect(
      handleDeleteAccountError(
        {
          code: "SESSION_EXPIRED",
          message: "Session expired. Re-authenticate to perform this action.",
        },
        true,
      ),
    ).toEqual({
      message:
        "Your session is no longer fresh. Sign in again or enter your password to continue.",
    })
  })

  it("does not mention a password to OAuth-only users with a stale session", () => {
    expect(
      handleDeleteAccountError(
        {
          code: "SESSION_EXPIRED",
          message: "Session expired. Re-authenticate to perform this action.",
        },
        false,
      ),
    ).toEqual({
      message: "Your session is no longer fresh. Sign in again to continue.",
    })
  })

  it("guides OAuth-only users to create a password", () => {
    expect(
      handleDeleteAccountError(
        {
          code: "CREDENTIAL_ACCOUNT_NOT_FOUND",
          message: "Credential account not found",
        },
        false,
      ),
    ).toEqual({
      field: "password",
      message:
        "You don't have a password for this account. Create one to confirm the deletion.",
    })
  })

  it("keeps the server message for unknown codes", () => {
    expect(
      handleDeleteAccountError(
        {
          code: "FAILED_TO_DELETE_USER",
          message: "Failed to delete user",
        },
        true,
      ),
    ).toEqual({ message: "Failed to delete user" })
  })
})
