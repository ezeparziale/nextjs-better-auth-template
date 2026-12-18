import {
  PERMISSION_KEY_ERROR_MESSAGE,
  PERMISSION_KEY_PATTERN,
  ROLE_KEY_ERROR_MESSAGE,
  ROLE_KEY_PATTERN,
} from "./rbac-patterns"
import {
  resolveSystemProtectionMode,
  SYSTEM_PROTECTION_MODE,
} from "./rbac-plugin/system-protection"
import type { RBACPluginOptions } from "./rbac-plugin/types"

export const RBAC_PLUGIN_OPTIONS = {
  minPermissionKeyLength: 5,
  permissionKeyPattern: PERMISSION_KEY_PATTERN,
  permissionKeyErrorMessage: PERMISSION_KEY_ERROR_MESSAGE,
  roleKeyPattern: ROLE_KEY_PATTERN,
  roleKeyErrorMessage: ROLE_KEY_ERROR_MESSAGE,
  seedPermissions: [
    {
      key: "user.read",
      name: "Read users",
      description: "Can view users.",
      isActive: true,
    },
    {
      key: "user.manage",
      name: "Manage users",
      description: "Can create, edit and remove users.",
      isActive: true,
    },
    {
      key: "settings.manage",
      name: "Manage settings",
      description: "Can update workspace settings.",
      isActive: true,
    },
  ],
  seedRoles: [
    {
      key: "admin",
      name: "Administrator",
      description: "Full access to the workspace.",
      isActive: true,
      permissions: ["user.read", "user.manage", "settings.manage"],
    },
    {
      key: "member",
      name: "Member",
      description: "Read-only access to users.",
      isActive: true,
      assignOnJoin: true,
      permissions: ["user.read"],
    },
  ],
  disabledEndpoints: [],
  systemProtectionMode: SYSTEM_PROTECTION_MODE,
} satisfies RBACPluginOptions

export const RBAC_SYSTEM_PROTECTION_MODE =
  resolveSystemProtectionMode(RBAC_PLUGIN_OPTIONS)
