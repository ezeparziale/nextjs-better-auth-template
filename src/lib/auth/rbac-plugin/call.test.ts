import { APIError } from "better-auth/api"
import { describe, expect, it } from "vitest"
import {
  createPaginationConfig,
  createValidationOptions,
  ensureUserIsAdmin,
} from "./call"
import { DEFAULT_PERMISSION_KEY_PATTERN, DEFAULT_ROLE_KEY_PATTERN } from "./validation"

describe("ensureUserIsAdmin", () => {
  it("allows admin role and trims comma-separated roles", () => {
    expect(() => ensureUserIsAdmin({ user: { role: "member, admin" } })).not.toThrow()
  })

  it("rejects missing or non-admin roles", () => {
    expect(() => ensureUserIsAdmin({ user: { role: null } })).toThrowError(APIError)
    expect(() => ensureUserIsAdmin({ user: { role: "member,user" } })).toThrowError(
      APIError,
    )
  })
})

describe("createValidationOptions", () => {
  it("returns defaults when options are empty", () => {
    expect(createValidationOptions({})).toEqual({
      permission: {
        minLength: 3,
        maxLength: 50,
        pattern: DEFAULT_PERMISSION_KEY_PATTERN,
        errorMessage: undefined,
      },
      role: {
        minLength: 3,
        maxLength: 50,
        pattern: DEFAULT_ROLE_KEY_PATTERN,
        errorMessage: undefined,
      },
    })
  })

  it("uses configured overrides", () => {
    const pattern = /^[a-z]+$/
    expect(
      createValidationOptions({
        minPermissionKeyLength: 2,
        maxPermissionKeyLength: 10,
        permissionKeyPattern: pattern,
        permissionKeyErrorMessage: "bad permission",
        minRoleKeyLength: 4,
        maxRoleKeyLength: 20,
        roleKeyPattern: pattern,
        roleKeyErrorMessage: "bad role",
      }),
    ).toEqual({
      permission: {
        minLength: 2,
        maxLength: 10,
        pattern,
        errorMessage: "bad permission",
      },
      role: {
        minLength: 4,
        maxLength: 20,
        pattern,
        errorMessage: "bad role",
      },
    })
  })
})

describe("createPaginationConfig", () => {
  it("returns defaults and respects overrides", () => {
    expect(createPaginationConfig({})).toEqual({
      defaultLimit: 10,
      maxLimit: 100,
      defaultOffset: 0,
      maxOffset: 10000,
    })
    expect(
      createPaginationConfig({
        defaultLimit: 5,
        maxLimit: 20,
        defaultOffset: 1,
        maxOffset: 50,
      }),
    ).toEqual({
      defaultLimit: 5,
      maxLimit: 20,
      defaultOffset: 1,
      maxOffset: 50,
    })
  })
})
