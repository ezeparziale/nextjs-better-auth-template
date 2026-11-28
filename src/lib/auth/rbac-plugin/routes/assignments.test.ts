import { beforeAll, describe, expect, it, vi } from "vitest"
import {
  assignRoleToUser,
  linkRoleToPermission,
  RBAC_ADMIN_EMAIL,
  RBAC_MEMBER_EMAIL,
  RBAC_PASSWORD,
  rbacAssignmentsApi,
  seedPermission,
  seedRole,
  setupRbacTest,
  signUpMember,
  type RbacAssignmentsApi,
  type RbacTestContext,
} from "../test-helpers"
import type { RBACEndpoint } from "../types"

const ALL_ASSIGNMENT_ENDPOINTS: RBACEndpoint[] = [
  "assignPermissionToRole",
  "removePermissionFromRole",
  "assignRoleToUser",
  "removeRoleFromUser",
  "bulkAssignRoleToUsers",
  "bulkRemoveRoleFromUsers",
  "bulkAssignPermissionsToRole",
  "bulkRemovePermissionsFromRole",
  "bulkRemoveRolesFromUser",
  "bulkRemoveRolesFromPermission",
  "bulkAssignRolesToUser",
  "bulkAssignPermissionToRoles",
]

describe("rbac-plugin routes/assignments", () => {
  let ctx: RbacTestContext
  let api: RbacAssignmentsApi
  let u1: string
  let u2: string
  let u3: string
  let systemRole: { id: string }
  let adminHeaders: Headers
  let memberHeaders: Headers

  const sampleCalls = (
    api: RbacAssignmentsApi,
    headers: Headers,
  ): (() => Promise<unknown>)[] => [
    () =>
      api.rbacAssignPermissionToRole({
        body: { roleId: "x", permissionId: "x" },
        headers,
      }),
    () =>
      api.rbacRemovePermissionFromRole({
        body: { roleId: "x", permissionId: "x" },
        headers,
      }),
    () => api.rbacAssignRoleToUser({ body: { userId: "x", roleId: "x" }, headers }),
    () => api.rbacRemoveRoleFromUser({ body: { userId: "x", roleId: "x" }, headers }),
    () =>
      api.rbacBulkAssignRoleToUsers({
        body: { roleId: "x", userIds: ["x"] },
        headers,
      }),
    () =>
      api.rbacBulkRemoveRoleFromUsers({
        body: { roleId: "x", userIds: ["x"] },
        headers,
      }),
    () =>
      api.rbacBulkAssignPermissionsToRole({
        body: { roleId: "x", permissionIds: ["x"] },
        headers,
      }),
    () =>
      api.rbacBulkRemovePermissionsFromRole({
        body: { roleId: "x", permissionIds: ["x"] },
        headers,
      }),
    () =>
      api.rbacBulkRemoveRolesFromUser({
        body: { userId: "x", roleIds: ["x"] },
        headers,
      }),
    () =>
      api.rbacBulkRemoveRolesFromPermission({
        body: { permissionId: "x", roleIds: ["x"] },
        headers,
      }),
    () =>
      api.rbacBulkAssignRolesToUser({
        body: { userId: "x", roleIds: ["x"] },
        headers,
      }),
    () =>
      api.rbacBulkAssignPermissionToRoles({
        body: { permissionId: "x", roleIds: ["x"] },
        headers,
      }),
  ]

  beforeAll(async () => {
    ctx = await setupRbacTest()
    api = rbacAssignmentsApi(ctx)
    await signUpMember(ctx)
    u1 = await signUpMember(ctx, "assign-u1@rbac.test", "Assign U1")
    u2 = await signUpMember(ctx, "assign-u2@rbac.test", "Assign U2")
    u3 = await signUpMember(ctx, "assign-u3@rbac.test", "Assign U3")
    systemRole = await seedRole(ctx, "system-protected", { isSystem: true })
    adminHeaders = (await ctx.signInWithUser(RBAC_ADMIN_EMAIL, RBAC_PASSWORD)).headers
    memberHeaders = (await ctx.signInWithUser(RBAC_MEMBER_EMAIL, RBAC_PASSWORD)).headers
  })

  describe("authorization", () => {
    it("rejects unauthenticated requests with 401 on all endpoints", async () => {
      for (const call of sampleCalls(api, new Headers())) {
        await expect(call()).rejects.toMatchObject({ statusCode: 401 })
      }
    })

    it("rejects non-admin sessions with 403 on all endpoints", async () => {
      for (const call of sampleCalls(api, memberHeaders)) {
        await expect(call()).rejects.toMatchObject({ statusCode: 403 })
      }
    })

    it("rejects bodies missing required fields with 400", async () => {
      const calls = [
        () =>
          api.rbacAssignPermissionToRole({
            body: { roleId: "x" } as unknown as {
              roleId: string
              permissionId: string
            },
            headers: adminHeaders,
          }),
        () =>
          api.rbacAssignRoleToUser({
            body: { userId: "x" } as unknown as {
              userId: string
              roleId: string
            },
            headers: adminHeaders,
          }),
        () =>
          api.rbacBulkAssignRoleToUsers({
            body: { roleId: "x" } as unknown as {
              roleId: string
              userIds: string[]
            },
            headers: adminHeaders,
          }),
        () =>
          api.rbacBulkAssignRolesToUser({
            body: { userId: "x" } as unknown as {
              userId: string
              roleIds: string[]
            },
            headers: adminHeaders,
          }),
        () =>
          api.rbacBulkAssignPermissionToRoles({
            body: { permissionId: "x" } as unknown as {
              permissionId: string
              roleIds: string[]
            },
            headers: adminHeaders,
          }),
      ]

      for (const call of calls) {
        await expect(call()).rejects.toMatchObject({ statusCode: 400 })
      }
    })
  })

  describe("rbac.assignPermissionToRole", () => {
    it("creates the assignment", async () => {
      const role = await seedRole(ctx, "ep1-role")
      const permission = await seedPermission(ctx, "ep1:perm")

      const result = await api.rbacAssignPermissionToRole({
        body: { roleId: role.id, permissionId: permission.id },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "Permission assigned to role successfully",
      })
    })

    it("is a no-op when the permission is already assigned", async () => {
      const role = await seedRole(ctx, "ep1-role-2")
      const permission = await seedPermission(ctx, "ep1:perm-2")
      await linkRoleToPermission(ctx, role.id, permission.id)

      const result = await api.rbacAssignPermissionToRole({
        body: { roleId: role.id, permissionId: permission.id },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "Permission already assigned to role",
      })
    })

    it("returns 404 ROLE_NOT_FOUND for an unknown role", async () => {
      await expect(
        api.rbacAssignPermissionToRole({
          body: { roleId: "ghost-role", permissionId: "x" },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: { code: "ROLE_NOT_FOUND" },
      })
    })

    it("returns 400 CANNOT_MODIFY_SYSTEM_ROLE for a system role", async () => {
      await expect(
        api.rbacAssignPermissionToRole({
          body: { roleId: systemRole.id, permissionId: "x" },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        body: { code: "CANNOT_MODIFY_SYSTEM_ROLE" },
      })
    })

    it("returns 404 PERMISSION_NOT_FOUND for an unknown permission", async () => {
      const role = await seedRole(ctx, "ep1-role-3")

      await expect(
        api.rbacAssignPermissionToRole({
          body: { roleId: role.id, permissionId: "ghost-perm" },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: { code: "PERMISSION_NOT_FOUND" },
      })
    })

    it("rethrows a create failure when the assignment was not created", async () => {
      const role = await seedRole(ctx, "ep1-race-role")
      const permission = await seedPermission(ctx, "ep1-race:perm")
      const context = await ctx.auth.$context
      const originalCreate = context.adapter.create.bind(context.adapter)
      const create = vi
        .spyOn(context.adapter, "create")
        .mockImplementation(async (args) => {
          if ((args as { model: string }).model === "rolePermission") {
            throw new Error("simulated concurrent insert")
          }
          return originalCreate(args as never)
        })

      try {
        await expect(
          api.rbacAssignPermissionToRole({
            body: { roleId: role.id, permissionId: permission.id },
            headers: adminHeaders,
          }),
        ).rejects.toThrowError("simulated concurrent insert")
      } finally {
        create.mockRestore()
      }
    })

    it("succeeds when a concurrent request created the assignment first", async () => {
      const role = await seedRole(ctx, "ep1-race-role-2")
      const permission = await seedPermission(ctx, "ep1-race:perm-2")
      const context = await ctx.auth.$context
      const originalCreate = context.adapter.create.bind(context.adapter)
      const create = vi
        .spyOn(context.adapter, "create")
        .mockImplementation(async (args) => {
          if ((args as { model: string }).model === "rolePermission") {
            await originalCreate(args as never)
            throw new Error("simulated concurrent insert")
          }
          return originalCreate(args as never)
        })

      try {
        const result = await api.rbacAssignPermissionToRole({
          body: { roleId: role.id, permissionId: permission.id },
          headers: adminHeaders,
        })

        expect(result).toEqual({
          success: true,
          message: "Permission assigned to role successfully",
        })
      } finally {
        create.mockRestore()
      }
    })
  })

  describe("rbac.removePermissionFromRole", () => {
    it("removes the assignment", async () => {
      const role = await seedRole(ctx, "ep2-role")
      const permission = await seedPermission(ctx, "ep2:perm")
      await linkRoleToPermission(ctx, role.id, permission.id)

      const result = await api.rbacRemovePermissionFromRole({
        body: { roleId: role.id, permissionId: permission.id },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "Permission removed from role successfully",
      })

      const row = await ctx.db.findOne({
        model: "rolePermission",
        where: [
          { field: "roleId", value: role.id },
          { field: "permissionId", value: permission.id },
        ],
      })
      expect(row).toBeNull()
    })

    it("returns 404 ROLE_NOT_FOUND for an unknown role", async () => {
      await expect(
        api.rbacRemovePermissionFromRole({
          body: { roleId: "ghost-role", permissionId: "x" },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: { code: "ROLE_NOT_FOUND" },
      })
    })

    it("returns 400 CANNOT_MODIFY_SYSTEM_ROLE for a system role", async () => {
      await expect(
        api.rbacRemovePermissionFromRole({
          body: { roleId: systemRole.id, permissionId: "x" },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        body: { code: "CANNOT_MODIFY_SYSTEM_ROLE" },
      })
    })

    it("returns 404 PERMISSION_NOT_FOUND for an unknown permission", async () => {
      const role = await seedRole(ctx, "ep2-role-2")

      await expect(
        api.rbacRemovePermissionFromRole({
          body: { roleId: role.id, permissionId: "ghost-perm" },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: { code: "PERMISSION_NOT_FOUND" },
      })
    })
  })

  describe("rbac.assignRoleToUser", () => {
    it("creates the assignment", async () => {
      const role = await seedRole(ctx, "ep3-role")

      const result = await api.rbacAssignRoleToUser({
        body: { userId: u1, roleId: role.id },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "Role assigned to user successfully",
      })
    })

    it("is a no-op when the user already has the role", async () => {
      const role = await seedRole(ctx, "ep3-role-2")
      await assignRoleToUser(ctx, u1, role.id)

      const result = await api.rbacAssignRoleToUser({
        body: { userId: u1, roleId: role.id },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "Role already assigned to user",
      })
    })

    it("returns 404 USER_NOT_FOUND for an unknown user", async () => {
      const role = await seedRole(ctx, "ep3-role-3")

      await expect(
        api.rbacAssignRoleToUser({
          body: { userId: "ghost-user", roleId: role.id },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: { code: "USER_NOT_FOUND" },
      })
    })

    it("returns 404 ROLE_NOT_FOUND for an unknown role", async () => {
      await expect(
        api.rbacAssignRoleToUser({
          body: { userId: u1, roleId: "ghost-role" },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: { code: "ROLE_NOT_FOUND" },
      })
    })

    it("rethrows a create failure when the assignment was not created", async () => {
      const role = await seedRole(ctx, "ep3-race-role")
      const context = await ctx.auth.$context
      const originalCreate = context.adapter.create.bind(context.adapter)
      const create = vi
        .spyOn(context.adapter, "create")
        .mockImplementation(async (args) => {
          if ((args as { model: string }).model === "userRole") {
            throw new Error("simulated concurrent insert")
          }
          return originalCreate(args as never)
        })

      try {
        await expect(
          api.rbacAssignRoleToUser({
            body: { userId: u2, roleId: role.id },
            headers: adminHeaders,
          }),
        ).rejects.toThrowError("simulated concurrent insert")
      } finally {
        create.mockRestore()
      }
    })

    it("succeeds when a concurrent request created the assignment first", async () => {
      const role = await seedRole(ctx, "ep3-race-role-2")
      const context = await ctx.auth.$context
      const originalCreate = context.adapter.create.bind(context.adapter)
      const create = vi
        .spyOn(context.adapter, "create")
        .mockImplementation(async (args) => {
          if ((args as { model: string }).model === "userRole") {
            await originalCreate(args as never)
            throw new Error("simulated concurrent insert")
          }
          return originalCreate(args as never)
        })

      try {
        const result = await api.rbacAssignRoleToUser({
          body: { userId: u2, roleId: role.id },
          headers: adminHeaders,
        })

        expect(result).toEqual({
          success: true,
          message: "Role assigned to user successfully",
        })
      } finally {
        create.mockRestore()
      }
    })
  })

  describe("rbac.removeRoleFromUser", () => {
    it("removes the assignment", async () => {
      const role = await seedRole(ctx, "ep4-role")
      await assignRoleToUser(ctx, u1, role.id)

      const result = await api.rbacRemoveRoleFromUser({
        body: { userId: u1, roleId: role.id },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "Role removed from user successfully",
      })

      const row = await ctx.db.findOne({
        model: "userRole",
        where: [
          { field: "userId", value: u1 },
          { field: "roleId", value: role.id },
        ],
      })
      expect(row).toBeNull()
    })

    it("returns 404 USER_NOT_FOUND for an unknown user", async () => {
      const role = await seedRole(ctx, "ep4-role-2")

      await expect(
        api.rbacRemoveRoleFromUser({
          body: { userId: "ghost-user", roleId: role.id },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: { code: "USER_NOT_FOUND" },
      })
    })

    it("returns 404 ROLE_NOT_FOUND for an unknown role", async () => {
      await expect(
        api.rbacRemoveRoleFromUser({
          body: { userId: u1, roleId: "ghost-role" },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: { code: "ROLE_NOT_FOUND" },
      })
    })
  })

  describe("rbac.bulkAssignRoleToUsers", () => {
    it("assigns the role to users that do not have it yet", async () => {
      const role = await seedRole(ctx, "ep5-role")
      await assignRoleToUser(ctx, u1, role.id)

      const result = await api.rbacBulkAssignRoleToUsers({
        body: { roleId: role.id, userIds: [u1, u2, u3] },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "Role assigned to 2 user(s)",
        assignedCount: 2,
        skippedCount: 1,
      })
    })

    it("returns 404 ROLE_NOT_FOUND for an unknown role", async () => {
      await expect(
        api.rbacBulkAssignRoleToUsers({
          body: { roleId: "ghost-role", userIds: [u1] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: { code: "ROLE_NOT_FOUND" },
      })
    })

    it("returns a no-op for an empty user list", async () => {
      const role = await seedRole(ctx, "ep5-role-2")

      const result = await api.rbacBulkAssignRoleToUsers({
        body: { roleId: role.id, userIds: [] },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "No users provided",
        assignedCount: 0,
        skippedCount: 0,
      })
    })

    it("returns 404 USER_NOT_FOUND when a user id does not exist", async () => {
      const role = await seedRole(ctx, "ep5-role-3")

      await expect(
        api.rbacBulkAssignRoleToUsers({
          body: { roleId: role.id, userIds: [u1, "ghost-user"] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: {
          code: "USER_NOT_FOUND",
          details: { missingUserIds: ["ghost-user"] },
        },
      })
    })

    it("returns 400 BATCH_TOO_LARGE above the batch cap", async () => {
      const role = await seedRole(ctx, "ep5-role-4")
      const ghostIds = Array.from({ length: 501 }, (_, i) => `ghost_${i}`)

      await expect(
        api.rbacBulkAssignRoleToUsers({
          body: { roleId: role.id, userIds: ghostIds },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        body: { code: "BATCH_TOO_LARGE" },
      })
    })
  })

  describe("rbac.bulkRemoveRoleFromUsers", () => {
    it("removes the role from users that have it", async () => {
      const role = await seedRole(ctx, "ep6-role")
      await assignRoleToUser(ctx, u1, role.id)
      await assignRoleToUser(ctx, u2, role.id)

      const result = await api.rbacBulkRemoveRoleFromUsers({
        body: { roleId: role.id, userIds: [u1, u2, u3] },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "Role removed from 2 user(s)",
        removedCount: 2,
      })
    })

    it("returns 404 ROLE_NOT_FOUND for an unknown role", async () => {
      await expect(
        api.rbacBulkRemoveRoleFromUsers({
          body: { roleId: "ghost-role", userIds: [u1] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: { code: "ROLE_NOT_FOUND" },
      })
    })

    it("returns a no-op for an empty user list", async () => {
      const role = await seedRole(ctx, "ep6-role-2")

      const result = await api.rbacBulkRemoveRoleFromUsers({
        body: { roleId: role.id, userIds: [] },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "No users provided",
        removedCount: 0,
      })
    })

    it("returns 404 USER_NOT_FOUND when a user id does not exist", async () => {
      const role = await seedRole(ctx, "ep6-role-3")

      await expect(
        api.rbacBulkRemoveRoleFromUsers({
          body: { roleId: role.id, userIds: ["ghost-user"] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: {
          code: "USER_NOT_FOUND",
          details: { missingUserIds: ["ghost-user"] },
        },
      })
    })
  })

  describe("rbac.bulkAssignPermissionsToRole", () => {
    it("assigns permissions the role does not have yet", async () => {
      const role = await seedRole(ctx, "ep7-role")
      const p1 = await seedPermission(ctx, "ep7:p1")
      const p2 = await seedPermission(ctx, "ep7:p2")
      await linkRoleToPermission(ctx, role.id, p1.id)

      const result = await api.rbacBulkAssignPermissionsToRole({
        body: { roleId: role.id, permissionIds: [p1.id, p2.id] },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "Assigned 1 permission(s) to role",
        assignedCount: 1,
        skippedCount: 1,
      })
    })

    it("returns 404 ROLE_NOT_FOUND for an unknown role", async () => {
      await expect(
        api.rbacBulkAssignPermissionsToRole({
          body: { roleId: "ghost-role", permissionIds: ["x"] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: { code: "ROLE_NOT_FOUND" },
      })
    })

    it("returns 400 CANNOT_MODIFY_SYSTEM_ROLE for a system role", async () => {
      const p1 = await seedPermission(ctx, "ep7:p3")

      await expect(
        api.rbacBulkAssignPermissionsToRole({
          body: { roleId: systemRole.id, permissionIds: [p1.id] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        body: { code: "CANNOT_MODIFY_SYSTEM_ROLE" },
      })
    })

    it("returns a no-op for an empty permission list", async () => {
      const role = await seedRole(ctx, "ep7-role-2")

      const result = await api.rbacBulkAssignPermissionsToRole({
        body: { roleId: role.id, permissionIds: [] },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "No permissions provided",
        assignedCount: 0,
        skippedCount: 0,
      })
    })

    it("returns 404 PERMISSION_NOT_FOUND when a permission id does not exist", async () => {
      const role = await seedRole(ctx, "ep7-role-3")

      await expect(
        api.rbacBulkAssignPermissionsToRole({
          body: { roleId: role.id, permissionIds: ["ghost-perm"] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: {
          code: "PERMISSION_NOT_FOUND",
          details: { missingPermissionIds: ["ghost-perm"] },
        },
      })
    })
  })

  describe("rbac.bulkRemovePermissionsFromRole", () => {
    it("removes the permissions assigned to the role", async () => {
      const role = await seedRole(ctx, "ep8-role")
      const p1 = await seedPermission(ctx, "ep8:p1")
      const p2 = await seedPermission(ctx, "ep8:p2")
      await linkRoleToPermission(ctx, role.id, p1.id)
      await linkRoleToPermission(ctx, role.id, p2.id)

      const result = await api.rbacBulkRemovePermissionsFromRole({
        body: { roleId: role.id, permissionIds: [p1.id, p2.id] },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "Removed 2 permission(s) from role",
        removedCount: 2,
      })
    })

    it("returns 404 ROLE_NOT_FOUND for an unknown role", async () => {
      await expect(
        api.rbacBulkRemovePermissionsFromRole({
          body: { roleId: "ghost-role", permissionIds: ["x"] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: { code: "ROLE_NOT_FOUND" },
      })
    })

    it("returns 400 CANNOT_MODIFY_SYSTEM_ROLE for a system role", async () => {
      const p1 = await seedPermission(ctx, "ep8:p3")

      await expect(
        api.rbacBulkRemovePermissionsFromRole({
          body: { roleId: systemRole.id, permissionIds: [p1.id] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        body: { code: "CANNOT_MODIFY_SYSTEM_ROLE" },
      })
    })

    it("returns a no-op for an empty permission list", async () => {
      const role = await seedRole(ctx, "ep8-role-2")

      const result = await api.rbacBulkRemovePermissionsFromRole({
        body: { roleId: role.id, permissionIds: [] },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "No permissions provided",
        removedCount: 0,
      })
    })

    it("returns 404 PERMISSION_NOT_FOUND when a permission id does not exist", async () => {
      const role = await seedRole(ctx, "ep8-role-3")

      await expect(
        api.rbacBulkRemovePermissionsFromRole({
          body: { roleId: role.id, permissionIds: ["ghost-perm"] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: {
          code: "PERMISSION_NOT_FOUND",
          details: { missingPermissionIds: ["ghost-perm"] },
        },
      })
    })
  })

  describe("rbac.bulkRemoveRolesFromUser", () => {
    it("removes the roles assigned to the user", async () => {
      const r1 = await seedRole(ctx, "ep9:r1")
      const r2 = await seedRole(ctx, "ep9:r2")
      await assignRoleToUser(ctx, u1, r1.id)
      await assignRoleToUser(ctx, u1, r2.id)

      const result = await api.rbacBulkRemoveRolesFromUser({
        body: { userId: u1, roleIds: [r1.id, r2.id] },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "Removed 2 role(s) from user",
        removedCount: 2,
      })
    })

    it("returns 404 USER_NOT_FOUND for an unknown user", async () => {
      await expect(
        api.rbacBulkRemoveRolesFromUser({
          body: { userId: "ghost-user", roleIds: ["x"] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: { code: "USER_NOT_FOUND" },
      })
    })

    it("returns a no-op for an empty role list", async () => {
      const result = await api.rbacBulkRemoveRolesFromUser({
        body: { userId: u1, roleIds: [] },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "No roles provided",
        removedCount: 0,
      })
    })
  })

  describe("rbac.bulkRemoveRolesFromPermission", () => {
    it("removes the roles the permission is assigned to", async () => {
      const permission = await seedPermission(ctx, "ep10:p")
      const r1 = await seedRole(ctx, "ep10:r1")
      const r2 = await seedRole(ctx, "ep10:r2")
      await linkRoleToPermission(ctx, r1.id, permission.id)
      await linkRoleToPermission(ctx, r2.id, permission.id)

      const result = await api.rbacBulkRemoveRolesFromPermission({
        body: { permissionId: permission.id, roleIds: [r1.id, r2.id] },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "Removed 2 role(s) from permission",
        removedCount: 2,
      })
    })

    it("returns 404 PERMISSION_NOT_FOUND for an unknown permission", async () => {
      await expect(
        api.rbacBulkRemoveRolesFromPermission({
          body: { permissionId: "ghost-perm", roleIds: ["x"] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: { code: "PERMISSION_NOT_FOUND" },
      })
    })

    it("returns a no-op for an empty role list", async () => {
      const permission = await seedPermission(ctx, "ep10:p2")

      const result = await api.rbacBulkRemoveRolesFromPermission({
        body: { permissionId: permission.id, roleIds: [] },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "No roles provided",
        removedCount: 0,
      })
    })

    it("returns 404 ROLE_NOT_FOUND when a role id does not exist", async () => {
      const permission = await seedPermission(ctx, "ep10:p3")
      const r1 = await seedRole(ctx, "ep10:r3")

      await expect(
        api.rbacBulkRemoveRolesFromPermission({
          body: { permissionId: permission.id, roleIds: [r1.id, "ghost-role"] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: {
          code: "ROLE_NOT_FOUND",
          details: { missingRoleIds: ["ghost-role"] },
        },
      })
    })

    it("returns 400 CANNOT_MODIFY_SYSTEM_ROLE when a target role is a system role", async () => {
      const permission = await seedPermission(ctx, "ep10:p4")

      await expect(
        api.rbacBulkRemoveRolesFromPermission({
          body: { permissionId: permission.id, roleIds: [systemRole.id] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        body: { code: "CANNOT_MODIFY_SYSTEM_ROLE" },
      })
    })
  })

  describe("rbac.bulkAssignRolesToUser", () => {
    it("assigns roles the user does not have yet", async () => {
      const r1 = await seedRole(ctx, "ep11:r1")
      const r2 = await seedRole(ctx, "ep11:r2")
      await assignRoleToUser(ctx, u1, r1.id)

      const result = await api.rbacBulkAssignRolesToUser({
        body: { userId: u1, roleIds: [r1.id, r2.id] },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "Assigned 1 role(s) to user",
        assignedCount: 1,
        skippedCount: 1,
      })
    })

    it("returns 404 USER_NOT_FOUND for an unknown user", async () => {
      await expect(
        api.rbacBulkAssignRolesToUser({
          body: { userId: "ghost-user", roleIds: ["x"] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: { code: "USER_NOT_FOUND" },
      })
    })

    it("returns a no-op for an empty role list", async () => {
      const result = await api.rbacBulkAssignRolesToUser({
        body: { userId: u1, roleIds: [] },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "No roles provided",
        assignedCount: 0,
        skippedCount: 0,
      })
    })

    it("returns 404 ROLE_NOT_FOUND when a role id does not exist", async () => {
      const r1 = await seedRole(ctx, "ep11:r3")

      await expect(
        api.rbacBulkAssignRolesToUser({
          body: { userId: u1, roleIds: [r1.id, "ghost-role"] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: {
          code: "ROLE_NOT_FOUND",
          details: { missingRoleIds: ["ghost-role"] },
        },
      })
    })
  })

  describe("rbac.bulkAssignPermissionToRoles", () => {
    it("assigns the permission to roles that do not have it yet", async () => {
      const permission = await seedPermission(ctx, "ep12:p")
      const r1 = await seedRole(ctx, "ep12:r1")
      const r2 = await seedRole(ctx, "ep12:r2")
      await linkRoleToPermission(ctx, r1.id, permission.id)

      const result = await api.rbacBulkAssignPermissionToRoles({
        body: { permissionId: permission.id, roleIds: [r1.id, r2.id] },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "Permission assigned to 1 role(s)",
        assignedCount: 1,
        skippedCount: 1,
      })
    })

    it("returns 404 PERMISSION_NOT_FOUND for an unknown permission", async () => {
      await expect(
        api.rbacBulkAssignPermissionToRoles({
          body: { permissionId: "ghost-perm", roleIds: ["x"] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: { code: "PERMISSION_NOT_FOUND" },
      })
    })

    it("returns a no-op for an empty role list", async () => {
      const permission = await seedPermission(ctx, "ep12:p2")

      const result = await api.rbacBulkAssignPermissionToRoles({
        body: { permissionId: permission.id, roleIds: [] },
        headers: adminHeaders,
      })

      expect(result).toEqual({
        success: true,
        message: "No roles provided",
        assignedCount: 0,
        skippedCount: 0,
      })
    })

    it("returns 404 ROLE_NOT_FOUND when a role id does not exist", async () => {
      const permission = await seedPermission(ctx, "ep12:p3")
      const r1 = await seedRole(ctx, "ep12:r3")

      await expect(
        api.rbacBulkAssignPermissionToRoles({
          body: { permissionId: permission.id, roleIds: [r1.id, "ghost-role"] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        body: {
          code: "ROLE_NOT_FOUND",
          details: { missingRoleIds: ["ghost-role"] },
        },
      })
    })

    it("returns 400 CANNOT_MODIFY_SYSTEM_ROLE when a target role is a system role", async () => {
      const permission = await seedPermission(ctx, "ep12:p4")

      await expect(
        api.rbacBulkAssignPermissionToRoles({
          body: { permissionId: permission.id, roleIds: [systemRole.id] },
          headers: adminHeaders,
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        body: { code: "CANNOT_MODIFY_SYSTEM_ROLE" },
      })
    })
  })

  describe("disabled endpoints", () => {
    let disabledCtx: RbacTestContext
    let disabledApi: RbacAssignmentsApi

    beforeAll(async () => {
      disabledCtx = await setupRbacTest(
        {},
        { disabledEndpoints: ALL_ASSIGNMENT_ENDPOINTS },
      )
      disabledApi = rbacAssignmentsApi(disabledCtx)
    })

    it("returns 404 for every disabled assignment endpoint", async () => {
      const headers = (
        await disabledCtx.signInWithUser(RBAC_ADMIN_EMAIL, RBAC_PASSWORD)
      ).headers

      for (const call of sampleCalls(disabledApi, headers)) {
        await expect(call()).rejects.toMatchObject({ statusCode: 404 })
      }
    })
  })
})
