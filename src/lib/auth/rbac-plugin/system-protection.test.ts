import { describe, expect, it } from "vitest"
import { rbacPlugin } from "./rbac"
import {
  resolveSystemProtectionMode,
  SYSTEM_PROTECTION_MODE,
} from "./system-protection"

describe("resolveSystemProtectionMode", () => {
  it("falls back to the shared default when no override is provided", () => {
    expect(resolveSystemProtectionMode()).toBe(SYSTEM_PROTECTION_MODE)
    expect(resolveSystemProtectionMode({})).toBe(SYSTEM_PROTECTION_MODE)
  })

  it("honors an explicit override", () => {
    expect(
      resolveSystemProtectionMode({ systemProtectionMode: "allow_metadata_edit" }),
    ).toBe("allow_metadata_edit")
  })
})

describe("rbacPlugin options", () => {
  it("exposes the effective options with defaults applied", () => {
    const plugin = rbacPlugin()

    expect(plugin.options.systemProtectionMode).toBe(SYSTEM_PROTECTION_MODE)
    expect(plugin.options.defaultLimit).toBe(10)
    expect(plugin.options.maxLimit).toBe(100)
  })

  it("exposes configured overrides", () => {
    const plugin = rbacPlugin({ systemProtectionMode: "allow_metadata_edit" })

    expect(plugin.options.systemProtectionMode).toBe("allow_metadata_edit")
  })
})
