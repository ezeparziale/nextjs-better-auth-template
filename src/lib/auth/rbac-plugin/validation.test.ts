import { APIError } from "better-auth/api"
import { describe, expect, it } from "vitest"
import {
  DEFAULT_PERMISSION_KEY_PATTERN,
  DEFAULT_ROLE_KEY_PATTERN,
  validateKey,
} from "./validation"

const options = {
  permission: {
    minLength: 3,
    maxLength: 50,
    pattern: DEFAULT_PERMISSION_KEY_PATTERN,
  },
  role: { minLength: 3, maxLength: 50, pattern: DEFAULT_ROLE_KEY_PATTERN },
}

const codeOf = (fn: () => unknown) => {
  try {
    fn()
  } catch (error) {
    return (error as APIError).body?.code
  }
  return undefined
}

describe("default key patterns", () => {
  it("accepts hyphens in both parts of a permission key", () => {
    expect(validateKey("permission", "post-comment:read-all", options)).toBe(
      "post-comment:read-all",
    )
  })

  it("rejects a permission key without a separator", () => {
    expect(codeOf(() => validateKey("permission", "read", options))).toBe(
      "INVALID_PERMISSION_KEY_FORMAT",
    )
  })

  it("rejects hyphens in a role key", () => {
    expect(codeOf(() => validateKey("role", "super-admin", options))).toBe(
      "INVALID_ROLE_KEY_FORMAT",
    )
  })
})

describe("validateKey edge cases", () => {
  it("rejects empty keys", () => {
    expect(codeOf(() => validateKey("role", "   ", options))).toBe("EMPTY_ROLE_KEY")
    expect(codeOf(() => validateKey("permission", "", options))).toBe(
      "EMPTY_PERMISSION_KEY",
    )
  })

  it("rejects keys outside length bounds with a descriptive message", () => {
    const err = (() => {
      try {
        validateKey("role", "ab", options)
      } catch (e) {
        return e as APIError
      }
    })()
    expect(err?.body?.code).toBe("INVALID_ROLE_KEY_LENGTH")
    expect(err?.body?.message).toContain("at least 3")

    const longErr = (() => {
      try {
        validateKey("permission", "a".repeat(60) + ":b", options)
      } catch (e) {
        return e as APIError
      }
    })()
    expect(longErr?.body?.code).toBe("INVALID_PERMISSION_KEY_LENGTH")
    expect(longErr?.body?.message).toContain("must not exceed 50")
  })

  it("uses a custom format error message when provided", () => {
    try {
      validateKey("role", "Bad-Role", {
        ...options,
        role: { ...options.role, errorMessage: "Role keys must be snake_case" },
      })
      throw new Error("expected to throw")
    } catch (e) {
      const err = e as APIError
      expect(err.body?.code).toBe("INVALID_ROLE_KEY_FORMAT")
      expect(err.body?.message).toBe("Role keys must be snake_case")
    }
  })
})
