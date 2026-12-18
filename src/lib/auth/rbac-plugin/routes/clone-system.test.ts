import { beforeAll, describe, expect, it } from "vitest"
import {
  RBAC_ADMIN_EMAIL,
  RBAC_PASSWORD,
  seedRole,
  setupRbacTest,
  type RbacTestContext,
} from "../test-helpers"

interface CloneApi {
  rbacCloneRole: (input: {
    body: { id: string; name: string; key: string }
    headers: Headers
  }) => Promise<{ role: { id: string; key: string; isSystem?: boolean } }>
  rbacClonePermission: (input: {
    body: { id: string; name: string; key: string }
    headers: Headers
  }) => Promise<{ permission: { id: string; key: string; isSystem?: boolean } }>
}

describe("rbac-plugin routes/clone-system", () => {
  let ctx: RbacTestContext
  let api: CloneApi
  let headers: Headers

  beforeAll(async () => {
    ctx = await setupRbacTest()
    api = ctx.auth.api as unknown as CloneApi
    headers = (await ctx.signInWithUser(RBAC_ADMIN_EMAIL, RBAC_PASSWORD)).headers
  })

  it("rejects cloning a system role", async () => {
    const source = await seedRole(ctx, "system_role", { isSystem: true })

    await expect(
      api.rbacCloneRole({
        body: { id: source.id, name: "System Copy", key: "system_role_copy" },
        headers,
      }),
    ).rejects.toMatchObject({
      statusCode: 400,
      body: { code: "CANNOT_CLONE_SYSTEM_ROLE" },
    })
  })

  it("rejects cloning a system permission", async () => {
    const source = await ctx.db.create<Record<string, unknown>, { id: string }>({
      model: "permission",
      data: {
        name: "System Permission",
        key: "system.permission",
        description: "System permission for clone tests",
        isActive: true,
        isSystem: true,
      },
    })

    await expect(
      api.rbacClonePermission({
        body: {
          id: source.id,
          name: "System Permission Copy",
          key: "system.permission_copy",
        },
        headers,
      }),
    ).rejects.toMatchObject({
      statusCode: 400,
      body: { code: "CANNOT_CLONE_SYSTEM_PERMISSION" },
    })
  })

  it("still clones non-system roles and permissions", async () => {
    const role = await seedRole(ctx, "custom_role")
    const roleCopy = await api.rbacCloneRole({
      body: { id: role.id, name: "Custom Copy", key: "custom_role_copy" },
      headers,
    })
    expect(roleCopy.role.key).toBe("custom_role_copy")
    expect(roleCopy.role.isSystem).toBe(false)

    const permission = await ctx.db.create<Record<string, unknown>, { id: string }>({
      model: "permission",
      data: {
        name: "Custom Permission",
        key: "custom:permission",
        description: "Custom permission for clone tests",
        isActive: true,
        isSystem: false,
      },
    })
    const permissionCopy = await api.rbacClonePermission({
      body: {
        id: permission.id,
        name: "Custom Permission Copy",
        key: "custom:permission_copy",
      },
      headers,
    })
    expect(permissionCopy.permission.key).toBe("custom:permission_copy")
    expect(permissionCopy.permission.isSystem).toBe(false)
  })
})
