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
