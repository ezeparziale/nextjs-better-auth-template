import type { AuthContext } from "better-auth"
import type {
  Permission,
  PermissionCreateInput,
  RBACPluginOptions,
  Role,
  RoleCreateInput,
  RolePermission,
  RolePermissionCreateInput,
} from "./types"
import type { RbacAdapter } from "./utils"
import { runInTransaction } from "./utils"
import { KeyValidationConfig, validateKey } from "./validation"

function normalizeSeedConfig(
  options: Required<Pick<RBACPluginOptions, "seedPermissions" | "seedRoles">>,
  validationOptions: KeyValidationConfig,
): Required<Pick<RBACPluginOptions, "seedPermissions" | "seedRoles">> {
  const invalid: string[] = []

  const seedPermissions = (options.seedPermissions ?? []).map((permission) => {
    try {
      return {
        ...permission,
        key: validateKey("permission", permission.key, validationOptions),
      }
    } catch {
      invalid.push(`permission "${permission.key}"`)
      return { ...permission, key: permission.key.trim() }
    }
  })

  const seedRoles = (options.seedRoles ?? []).map((role) => {
    let key = role.key.trim()

    try {
      key = validateKey("role", role.key, validationOptions)
    } catch {
      invalid.push(`role "${role.key}"`)
    }

    const permissions = role.permissions
      ? [
          ...new Set(
            role.permissions.map((permission) => permission.trim()).filter(Boolean),
          ),
        ]
      : role.permissions

    return { ...role, key, permissions }
  })

  if (invalid.length > 0) {
    throw new Error(
      `Invalid seed configuration: ${invalid.length} invalid key(s). ` +
        `Fix the seed options before starting the server, the seed will not run:\n` +
        invalid.map((entry) => `  - ${entry}`).join("\n"),
    )
  }

  return { seedPermissions, seedRoles }
}

async function validateSeedReferences(
  db: RbacAdapter,
  config: Required<Pick<RBACPluginOptions, "seedPermissions" | "seedRoles">>,
) {
  const declaredPermissionKeys = new Set(
    (config.seedPermissions ?? []).map((permission) => permission.key),
  )

  const referencedKeys = [
    ...new Set((config.seedRoles ?? []).flatMap((role) => role.permissions ?? [])),
  ]

  const missing: string[] = []

  for (const permissionKey of referencedKeys) {
    if (declaredPermissionKeys.has(permissionKey)) continue

    const existing = await db.findOne<Permission>({
      model: "permission",
      where: [{ field: "key", operator: "eq", value: permissionKey }],
    })

    if (!existing) {
      missing.push(permissionKey)
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `Invalid seed configuration: ${missing.length} referenced permission(s) do not exist. ` +
        `Fix the seed options before starting the server, the seed will not run:\n` +
        missing.map((key) => `  - permission "${key}"`).join("\n"),
    )
  }
}

/**
 * Seeds permissions into the database if they don't already exist
 *
 * No per-item try/catch: a caught statement error aborts a Postgres
 * transaction, so the seed would keep "succeeding" while writing nothing.
 */
async function seedPermissions(
  db: RbacAdapter,
  permissions: RBACPluginOptions["seedPermissions"],
) {
  if (!permissions || permissions.length === 0) return

  for (const permission of permissions) {
    // Check if permission already exists
    const existing = await db.findOne<Permission>({
      model: "permission",
      where: [{ field: "key", operator: "eq", value: permission.key }],
    })

    if (!existing) {
      await db.create<PermissionCreateInput, Permission>({
        model: "permission",
        data: {
          key: permission.key,
          name: permission.name,
          description: permission.description,
          isActive: permission.isActive ?? true,
          isSystem: true,
          createdBy: "system",
          updatedBy: "system",
        },
      })
      console.log(`Permission created: ${permission.key}`)
    }
  }
}

/**
 * Seeds roles into the database if they don't already exist
 * Also associates permissions with roles
 */
async function seedRoles(db: RbacAdapter, roles: RBACPluginOptions["seedRoles"]) {
  if (!roles || roles.length === 0) return

  for (const role of roles) {
    // Check if role already exists
    const existing = await db.findOne<Role>({
      model: "role",
      where: [{ field: "key", operator: "eq", value: role.key }],
    })

    if (!existing) {
      const createdRole = await db.create<RoleCreateInput, Role>({
        model: "role",
        data: {
          key: role.key,
          name: role.name,
          description: role.description,
          isActive: role.isActive ?? true,
          assignOnJoin: role.assignOnJoin ?? false,
          isSystem: true,
          createdBy: "system",
          updatedBy: "system",
        },
      })
      console.log(`Role created: ${role.key}`)

      // Associate permissions with the role
      if (role.permissions && role.permissions.length > 0) {
        await associatePermissionsToRole(db, createdRole.id, role.permissions)
      }
    }
  }
}

/**
 * Associates permissions to a role by permission keys
 */
async function associatePermissionsToRole(
  db: RbacAdapter,
  roleId: string,
  permissionKeys: string[],
) {
  for (const permissionKey of permissionKeys) {
    // Find the permission by key
    const permission = await db.findOne<Permission>({
      model: "permission",
      where: [{ field: "key", operator: "eq", value: permissionKey }],
    })

    if (!permission) {
      throw new Error(
        `Invalid seed configuration: referenced permission "${permissionKey}" was not found during role association.`,
      )
    }

    await db.create<RolePermissionCreateInput, RolePermission>({
      model: "rolePermission",
      data: {
        roleId: roleId,
        permissionId: permission.id,
      },
    })
    console.log(`Permission assigned: ${permissionKey}`)
  }
}

/**
 * Main function to seed all RBAC data
 */
export async function seedRBACData(
  ctx: AuthContext,
  options: Required<Pick<RBACPluginOptions, "seedPermissions" | "seedRoles">>,
  validationOptions: KeyValidationConfig,
) {
  const normalized = normalizeSeedConfig(options, validationOptions)

  try {
    // Validate references before writing so a broken config fails the boot
    // instead of silently creating roles with missing permissions.
    await validateSeedReferences(ctx.adapter, normalized)

    // Runs the whole seed within a transaction so a mid-way failure rolls
    // everything back instead of leaving a half-seeded database. Falls back to
    // sequential execution when the adapter has no transactions.
    await runInTransaction(ctx.adapter, async (db) => {
      // Seed permissions first (roles depend on them)
      await seedPermissions(db, normalized.seedPermissions)

      // Then seed roles with their permission associations
      await seedRoles(db, normalized.seedRoles)
    })
  } catch (error) {
    console.error("Error seeding RBAC data:", error)
    throw error
  }
}
