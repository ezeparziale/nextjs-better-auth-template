import { beforeAll, describe, expect, it, vi } from "vitest"
import {
  RBAC_ADMIN_EMAIL,
  RBAC_PASSWORD,
  seedPermission,
  seedRole,
  setupRbacTest,
  type RbacTestContext,
} from "../test-helpers"

interface ListApi {
  rbacListRoles: (input: {
    query?: Record<string, unknown>
    headers: Headers
  }) => Promise<unknown>
  rbacGetRolesOptions: (input: {
    query?: Record<string, unknown>
    headers: Headers
  }) => Promise<unknown>
  rbacListPermissions: (input: {
    query?: Record<string, unknown>
    headers: Headers
  }) => Promise<unknown>
  rbacGetPermissionsOptions: (input: {
    query?: Record<string, unknown>
    headers: Headers
  }) => Promise<unknown>
  rbacGetRolePermissions: (input: {
    query: { roleId: string }
    headers: Headers
  }) => Promise<unknown>
  rbacGetRoleUsers: (input: {
    query: { roleId: string }
    headers: Headers
  }) => Promise<unknown>
  rbacGetPermissionRoles: (input: {
    query: { permissionId: string }
    headers: Headers
  }) => Promise<unknown>
  rbacGetUserRoles: (input: {
    query: { userId: string }
    headers: Headers
  }) => Promise<unknown>
  rbacGetUserPermissions: (input: {
    query: { userId: string }
    headers: Headers
  }) => Promise<unknown>
  rbacGetUsersOptions: (input: {
    query?: Record<string, unknown>
    headers: Headers
  }) => Promise<unknown>
}

describe("rbac-plugin routes/list-errors", () => {
  let ctx: RbacTestContext
  let api: ListApi
  let headers: Headers
  let roleId: string
  let permissionId: string
  let userId: string

  beforeAll(async () => {
    ctx = await setupRbacTest()
    api = ctx.auth.api as unknown as ListApi
    headers = (await ctx.signInWithUser(RBAC_ADMIN_EMAIL, RBAC_PASSWORD)).headers
    roleId = (await seedRole(ctx, "list_error_role")).id
    permissionId = (await seedPermission(ctx, "list:error")).id
    userId = (
      await ctx.auth.api.signUpEmail({
        body: {
          email: "list-error-user@rbac.test",
          password: "test123456",
          name: "List Error User",
        },
      })
    ).user.id

    await ctx.db.create({ model: "rolePermission", data: { roleId, permissionId } })
    await ctx.db.create({ model: "userRole", data: { userId, roleId } })
  })

  it("propagates adapter failures instead of returning empty 200 lists", async () => {
    const calls: Array<{ model: string; run: () => Promise<unknown> }> = [
      { model: "role", run: () => api.rbacListRoles({ query: {}, headers }) },
      { model: "role", run: () => api.rbacGetRolesOptions({ query: {}, headers }) },
      {
        model: "permission",
        run: () => api.rbacListPermissions({ query: {}, headers }),
      },
      {
        model: "permission",
        run: () => api.rbacGetPermissionsOptions({ query: {}, headers }),
      },
      {
        model: "permission",
        run: () => api.rbacGetRolePermissions({ query: { roleId }, headers }),
      },
      {
        model: "user",
        run: () => api.rbacGetRoleUsers({ query: { roleId }, headers }),
      },
      {
        model: "role",
        run: () => api.rbacGetPermissionRoles({ query: { permissionId }, headers }),
      },
      {
        model: "role",
        run: () => api.rbacGetUserRoles({ query: { userId }, headers }),
      },
      {
        model: "permission",
        run: () => api.rbacGetUserPermissions({ query: { userId }, headers }),
      },
      { model: "user", run: () => api.rbacGetUsersOptions({ query: {}, headers }) },
    ]

    for (const call of calls) {
      const context = await ctx.auth.$context
      const originalFindMany = context.adapter.findMany.bind(context.adapter)
      const originalCount = context.adapter.count.bind(context.adapter)
      const findMany = vi
        .spyOn(context.adapter, "findMany")
        .mockImplementation(async (args) => {
          if (args.model === call.model) throw new Error("db down")
          return originalFindMany(args)
        })
      const count = vi
        .spyOn(context.adapter, "count")
        .mockImplementation(async (args) => {
          if (args.model === call.model) throw new Error("db down")
          return originalCount(args)
        })

      try {
        await expect(call.run()).rejects.toThrow("db down")
      } finally {
        findMany.mockRestore()
        count.mockRestore()
      }
    }
  })
})
