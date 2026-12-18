import { beforeAll, describe, expect, it } from "vitest"
import {
  RBAC_ADMIN_EMAIL,
  RBAC_PASSWORD,
  seedPermission,
  seedRole,
  setupRbacTest,
  type RbacTestContext,
} from "../test-helpers"

interface SortApi {
  rbacListRoles: (input: {
    query?: Record<string, unknown>
    headers: Headers
  }) => Promise<{
    data: { roles: Array<{ key: string; isSystem: boolean }> }
    total: number
  }>
  rbacListPermissions: (input: {
    query?: Record<string, unknown>
    headers: Headers
  }) => Promise<{
    data: { permissions: Array<{ key: string; isSystem: boolean }> }
    total: number
  }>
  rbacGetRolesOptions: (input: {
    query?: Record<string, unknown>
    headers: Headers
  }) => Promise<{ options: Array<{ key: string; isSystem: boolean }> }>
  rbacGetPermissionsOptions: (input: {
    query?: Record<string, unknown>
    headers: Headers
  }) => Promise<{ options: Array<{ key: string }> }>
}

describe("rbac-plugin routes/sort-system-fields", () => {
  let ctx: RbacTestContext
  let api: SortApi
  let headers: Headers

  beforeAll(async () => {
    ctx = await setupRbacTest()
    api = ctx.auth.api as unknown as SortApi
    headers = (await ctx.signInWithUser(RBAC_ADMIN_EMAIL, RBAC_PASSWORD)).headers

    await seedRole(ctx, "custom_role", { isSystem: false, assignOnJoin: true })
    await seedRole(ctx, "system_role", { isSystem: true, assignOnJoin: false })
    await seedPermission(ctx, "custom:permission", { isSystem: false })
    await seedPermission(ctx, "system:permission", { isSystem: true })
  })

  it("sorts roles by isSystem", async () => {
    const result = await api.rbacListRoles({
      query: { sortBy: "isSystem", sortDirection: "desc" },
      headers,
    })

    expect(result.data.roles.map((role) => role.key)).toEqual([
      "system_role",
      "custom_role",
    ])
  })

  it("sorts roles by assignOnJoin", async () => {
    const result = await api.rbacListRoles({
      query: { sortBy: "assignOnJoin", sortDirection: "desc" },
      headers,
    })

    expect(result.data.roles.map((role) => role.key)).toEqual([
      "custom_role",
      "system_role",
    ])
  })

  it("sorts role options by assignOnJoin", async () => {
    const result = await api.rbacGetRolesOptions({
      query: { sortBy: "assignOnJoin", sortDirection: "desc" },
      headers,
    })

    expect(result.options.map((role) => role.key)).toEqual([
      "custom_role",
      "system_role",
    ])
  })

  it("sorts permissions by isSystem", async () => {
    const result = await api.rbacListPermissions({
      query: { sortBy: "isSystem", sortDirection: "desc" },
      headers,
    })

    expect(result.data.permissions.map((permission) => permission.key)).toEqual([
      "system:permission",
      "custom:permission",
    ])
  })

  it("sorts permission options by isSystem", async () => {
    const result = await api.rbacGetPermissionsOptions({
      query: { sortBy: "isSystem", sortDirection: "desc" },
      headers,
    })

    expect(result.options.map((permission) => permission.key)).toEqual([
      "system:permission",
      "custom:permission",
    ])
  })
})
