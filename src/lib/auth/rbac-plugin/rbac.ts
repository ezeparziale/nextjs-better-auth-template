import type { BetterAuthPlugin } from "better-auth"
import { assignBatch } from "./batch-assign"
import { createValidationOptions } from "./call"
import { RBAC_ERROR_CODES } from "./error-codes"
import * as routes from "./routes"
import { schema } from "./schema"
import { seedRBACData } from "./seed"
import { SYSTEM_PROTECTION_MODE } from "./system-protection"
import type { RBACPluginOptions, Role } from "./types"
import { DEFAULT_WRITE_CONCURRENCY } from "./utils"
import { DEFAULT_PERMISSION_KEY_PATTERN, DEFAULT_ROLE_KEY_PATTERN } from "./validation"

export const rbacPlugin = <O extends RBACPluginOptions>(options?: O | undefined) => {
  const opts = {
    // Pagination
    defaultLimit: 10,
    maxLimit: 100,
    defaultOffset: 0,
    // Batch assignments
    maxBatchAssignmentSize: 500,
    // Seed
    seedPermissions: [],
    seedRoles: [],
    // Permission key format
    minPermissionKeyLength: 3,
    maxPermissionKeyLength: 50,
    permissionKeyPattern: DEFAULT_PERMISSION_KEY_PATTERN,
    permissionKeyErrorMessage: undefined,
    // Role key format
    minRoleKeyLength: 3,
    maxRoleKeyLength: 50,
    roleKeyPattern: DEFAULT_ROLE_KEY_PATTERN,
    roleKeyErrorMessage: undefined,
    disabledEndpoints: [],
    // System protection
    systemProtectionMode: SYSTEM_PROTECTION_MODE,
    ...options,
  }

  return {
    id: "rbac",
    schema: schema,
    hooks: {
      after: [],
    },
    endpoints: {
      // Assignments
      rbacAssignPermissionToRole: routes.rbacAssignPermissionToRole(opts),
      rbacRemovePermissionFromRole: routes.rbacRemovePermissionFromRole(opts),
      rbacAssignRoleToUser: routes.rbacAssignRoleToUser(opts),
      rbacRemoveRoleFromUser: routes.rbacRemoveRoleFromUser(opts),
      rbacBulkAssignRoleToUsers: routes.rbacBulkAssignRoleToUsers(opts),
      rbacBulkRemoveRoleFromUsers: routes.rbacBulkRemoveRoleFromUsers(opts),
      rbacBulkAssignRolesToUser: routes.rbacBulkAssignRolesToUser(opts),
      rbacBulkRemoveRolesFromUser: routes.rbacBulkRemoveRolesFromUser(opts),
      rbacBulkAssignPermissionsToRole: routes.rbacBulkAssignPermissionsToRole(opts),
      rbacBulkRemovePermissionsFromRole: routes.rbacBulkRemovePermissionsFromRole(opts),
      rbacBulkAssignPermissionToRoles: routes.rbacBulkAssignPermissionToRoles(opts),
      rbacBulkRemoveRolesFromPermission: routes.rbacBulkRemoveRolesFromPermission(opts),

      // Permissions
      rbacListPermissions: routes.rbacListPermissions(opts),
      rbacGetPermission: routes.rbacGetPermission(opts),
      rbacCreatePermission: routes.rbacCreatePermission(opts),
      rbacClonePermission: routes.rbacClonePermission(opts),
      rbacUpdatePermission: routes.rbacUpdatePermission(opts),
      rbacDeletePermission: routes.rbacDeletePermission(opts),
      rbacGetPermissionsOptions: routes.rbacGetPermissionsOptions(opts),
      rbacGetPermissionRoles: routes.rbacGetPermissionRoles(opts),

      // Queries
      rbacCheckPermission: routes.rbacCheckPermission(opts),
      rbacHasPermission: routes.rbacHasPermission(opts),

      // Roles
      rbacListRoles: routes.rbacListRoles(opts),
      rbacGetRole: routes.rbacGetRole(opts),
      rbacCreateRole: routes.rbacCreateRole(opts),
      rbacCloneRole: routes.rbacCloneRole(opts),
      rbacUpdateRole: routes.rbacUpdateRole(opts),
      rbacDeleteRole: routes.rbacDeleteRole(opts),
      rbacGetRolesOptions: routes.rbacGetRolesOptions(opts),
      rbacGetRolePermissions: routes.rbacGetRolePermissions(opts),
      rbacGetRoleUsers: routes.rbacGetRoleUsers(opts),

      // Users
      rbacGetUserRoles: routes.rbacGetUserRoles(opts),
      rbacGetUserPermissions: routes.rbacGetUserPermissions(opts),
      rbacSetUserRoles: routes.rbacSetUserRoles(opts),
      rbacGetUsersOptions: routes.rbacGetUsersOptions(opts),
      rbacUpdateUser: routes.rbacUpdateUser(opts),
    },
    $ERROR_CODES: RBAC_ERROR_CODES,
    options: opts,
    async init(ctx) {
      // Seed RBAC data if options are provided
      if (opts && (opts.seedPermissions || opts.seedRoles)) {
        await seedRBACData(ctx, opts, createValidationOptions(opts))
      }
      // Clean up userRole rows when a user is deleted, and auto-assign
      // `assignOnJoin` roles when a user is created (any sign-up path:
      // credential, invitation acceptance, social login, admin create).
      return {
        options: {
          databaseHooks: {
            user: {
              create: {
                after: async (user) => {
                  try {
                    // Auto-assign roles flagged with assignOnJoin to new users.
                    // Non-blocking by design: a failure here must never break
                    // the sign-up flow.
                    const roles = await ctx.adapter.findMany<Role>({
                      model: "role",
                      where: [{ field: "assignOnJoin", value: true }],
                    })

                    if (roles.length === 0) return

                    // `assignBatch` runs the inserts in a transaction, so a
                    // failure part-way through leaves the user with none of the
                    // `assignOnJoin` roles instead of an arbitrary subset of
                    // them. A role assigned by a concurrent writer is counted
                    // as skipped rather than breaking the sign-up.
                    await assignBatch({
                      adapter: ctx.adapter,
                      model: "userRole",
                      targetField: "userId",
                      targetValue: user.id,
                      itemField: "roleId",
                      itemIds: roles.map((role) => role.id),
                      buildData: (roleId) => ({ userId: user.id, roleId }),
                      concurrency:
                        opts.maxBatchWriteConcurrency ?? DEFAULT_WRITE_CONCURRENCY,
                    })
                  } catch (error) {
                    console.error(
                      `Failed to auto-assign assignOnJoin roles to user ${user.id}:`,
                      error,
                    )
                  }
                },
              },
              delete: {
                before: async (user) => {
                  await ctx.adapter.deleteMany({
                    model: "userRole",
                    where: [{ field: "userId", value: user.id }],
                  })
                },
              },
            },
          },
        },
      }
    },
  } satisfies BetterAuthPlugin
}
