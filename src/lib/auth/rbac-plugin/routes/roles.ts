import type { Where } from "better-auth"
import { APIError, createAuthEndpoint } from "better-auth/api"
import * as z from "zod"
import {
  buildFilterWhere,
  zBooleanFilter,
  zDayFilter,
  type FilterFieldConfig,
} from "../../shared/filters"
import type { OpenApiParameter } from "../../shared/openapi-types"
import {
  createPaginationConfig,
  createValidationOptions,
  ensureUserIsAdmin,
  rbacMiddleware,
} from "../call"
import { RBAC_ERROR_CODES } from "../error-codes"
import { resolveSystemProtectionMode } from "../system-protection"
import type {
  Permission,
  RBACPluginOptions,
  Role,
  RoleCreateInput,
  RolePermission,
  RolePermissionCreateInput,
  User,
  UserRole,
  UserRoleCreateInput,
} from "../types"
import {
  dedupeIds,
  DEFAULT_WRITE_CONCURRENCY,
  findMissingIds,
  getPaginationParams,
  mapWithConcurrency,
  normalizeIdBatch,
  runInTransaction,
} from "../utils"
import { validateKey } from "../validation"
import { sortByPermission, sortByRole, sortByUser, sortDirection } from "./sort-schemas"

/**
 * ### Endpoint
 *
 * GET `/rbac/list-roles`
 *
 * ### API Methods
 *
 * **server:**
 * `auth.api.rbacListRoles`
 *
 * **client:**
 * `authClient.rbac.listRoles`
 */
export const rbacListRoles = <O extends RBACPluginOptions>(options: O) => {
  const paginationConfig = createPaginationConfig(options)

  return createAuthEndpoint(
    "/rbac/list-roles",
    {
      method: "GET",
      use: [rbacMiddleware],
      query: z.object({
        searchValue: z.string().optional().meta({
          description: "The value to search.",
        }),
        searchField: z.enum(["name", "key"]).optional().meta({
          description:
            "The field to search in, defaults to name. Can be `name` or `key`.",
        }),
        searchOperator: z
          .enum(["contains", "starts_with", "ends_with"])
          .meta({
            description:
              'The operator to use for the search. Can be `contains`, `starts_with` or `ends_with`. Eg: "contains"',
          })
          .optional(),
        limit: z
          .string()
          .meta({ description: "The number of roles to return." })
          .or(z.number())
          .optional()
          .default(paginationConfig.defaultLimit),
        offset: z
          .string()
          .meta({
            description: "The offset to start from.",
          })
          .or(z.number())
          .optional()
          .default(paginationConfig.defaultOffset),
        sortBy: sortByRole,
        sortDirection,
        isActive: zBooleanFilter,
        isSystem: zBooleanFilter,
        assignOnJoin: zBooleanFilter,
        createdAt: zDayFilter,
        createdFrom: zDayFilter,
        createdTo: zDayFilter,
        updatedAt: zDayFilter,
        updatedFrom: zDayFilter,
        updatedTo: zDayFilter,
      }),
      metadata: {
        openapi: {
          operationId: "rbac.listRoles",
          summary: "List roles",
          description:
            "List roles with pagination, search, sorting and typed filters. Returns the matching roles plus the total count, limit and offset used.",
          parameters: [
            {
              name: "searchValue",
              in: "query",
              description: "The value to search.",
              schema: {
                type: "string",
                example: "editor",
              },
            },
            {
              name: "searchField",
              in: "query",
              description:
                "The field to search in, defaults to name. Can be `name` or `key`.",
              schema: {
                type: "string",
                enum: ["name", "key"],
              },
              examples: {
                name: { value: "name" },
                key: { value: "key" },
              },
            },
            {
              name: "searchOperator",
              in: "query",
              description: "The operator to use for the search.",
              schema: {
                type: "string",
                enum: ["contains", "starts_with", "ends_with"],
              },
              examples: {
                contains: {
                  summary: "Partial match",
                  description: "Returns any record that contains the entered substring",
                  value: "contains",
                },
                starts_with: {
                  summary: "Starts with",
                  description: "Returns records that start exactly with the given term",
                  value: "starts_with",
                },
                ends_with: {
                  summary: "Ends with",
                  description: "Returns records that end with the specified term",
                  value: "ends_with",
                },
              },
            },
            {
              name: "limit",
              in: "query",
              description: "The number of roles to return.",
              schema: {
                type: "integer",
                example: "10",
              },
            },
            {
              name: "offset",
              in: "query",
              description: "The offset to start from.",
              schema: {
                type: "integer",
                example: "0",
              },
            },
            {
              name: "sortBy",
              in: "query",
              description:
                "The role field to sort by. Allowed: id, name, key, isActive, isSystem, assignOnJoin, createdAt, updatedAt, createdBy, updatedBy.",
              schema: {
                type: "string",
                enum: [
                  "id",
                  "name",
                  "key",
                  "isActive",
                  "isSystem",
                  "assignOnJoin",
                  "createdAt",
                  "updatedAt",
                  "createdBy",
                  "updatedBy",
                ],
              },
              examples: {
                id: { value: "id" },
                name: { value: "name" },
                key: { value: "key" },
                isActive: { value: "isActive" },
                isSystem: { value: "isSystem" },
                assignOnJoin: { value: "assignOnJoin" },
                createdAt: { value: "createdAt" },
                updatedAt: { value: "updatedAt" },
                createdBy: { value: "createdBy" },
                updatedBy: { value: "updatedBy" },
              },
            },
            {
              name: "sortDirection",
              in: "query",
              description: "The direction to sort by.",
              schema: {
                type: "string",
                enum: ["asc", "desc"],
              },
              examples: {
                asc: { value: "asc" },
                desc: { value: "desc" },
              },
            },
            {
              name: "isActive",
              in: "query",
              description:
                "Filter the returned roles by their active status. Accepts a boolean (true/1/yes/on, false/0/no/off) or a comma-separated/repeated list.",
              schema: {
                type: "string",
              },
              examples: {
                active: { value: "true" },
                inactive: { value: "false" },
              },
            },
            {
              name: "isSystem",
              in: "query",
              description:
                "Filter by system status. Accepts a boolean (true/1/yes/on, false/0/no/off) or a comma-separated/repeated list.",
              schema: {
                type: "string",
              },
              examples: {
                system: { value: "true" },
                user_created: { value: "false" },
              },
            },
            {
              name: "assignOnJoin",
              in: "query",
              description:
                "Filter by on-join assignment. Accepts a boolean (true/1/yes/on, false/0/no/off) or a comma-separated/repeated list.",
              schema: {
                type: "string",
              },
              examples: {
                on_join: { value: "true" },
                manual: { value: "false" },
              },
            },
            {
              name: "createdAt",
              in: "query",
              description: "Filter by creation day (YYYY-MM-DD, UTC).",
              schema: {
                type: "string",
                example: "2026-09-22",
              },
            },
            {
              name: "createdFrom",
              in: "query",
              description: "Filter by creation day start (inclusive, YYYY-MM-DD).",
              schema: {
                type: "string",
                example: "2026-09-01",
              },
            },
            {
              name: "createdTo",
              in: "query",
              description: "Filter by creation day end (exclusive, YYYY-MM-DD).",
              schema: {
                type: "string",
                example: "2026-09-22",
              },
            },
            {
              name: "updatedAt",
              in: "query",
              description: "Filter by last update day (YYYY-MM-DD, UTC).",
              schema: {
                type: "string",
                example: "2026-09-22",
              },
            },
            {
              name: "updatedFrom",
              in: "query",
              description: "Filter by last update day start (inclusive, YYYY-MM-DD).",
              schema: {
                type: "string",
                example: "2026-09-01",
              },
            },
            {
              name: "updatedTo",
              in: "query",
              description: "Filter by last update day end (exclusive, YYYY-MM-DD).",
              schema: {
                type: "string",
                example: "2026-09-22",
              },
            },
          ] satisfies OpenApiParameter[],
          responses: {
            200: {
              description: "List roles",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      data: {
                        description: "The list payload.",
                        type: "object",
                        properties: {
                          roles: {
                            description: "The list payload items.",
                            type: "array",
                            items: {
                              $ref: "#/components/schemas/Role",
                            },
                          },
                        },
                      },
                      total: {
                        type: "number",
                        description: "Total number of matching records.",
                        example: 42,
                      },
                      limit: {
                        type: "number",
                        description: "Maximum number of records returned.",
                        example: 10,
                      },
                      offset: {
                        type: "number",
                        description: "Offset used for pagination.",
                        example: 0,
                      },
                    },
                  },
                  examples: {
                    roles: {
                      summary: "List of roles",
                      value: {
                        data: {
                          roles: [
                            {
                              id: "role_8xKdMqQ2",
                              name: "Editor",
                              key: "editor",
                              description:
                                "Can edit content and manage their own posts.",
                              isActive: true,
                              assignOnJoin: false,
                              isSystem: false,
                              createdAt: "2026-09-18T15:04:05.000Z",
                              updatedAt: "2026-09-20T09:12:33.000Z",
                              createdBy: "admin@app.dev",
                              updatedBy: "admin@app.dev",
                            },
                          ],
                        },
                        total: 42,
                        limit: 10,
                        offset: 0,
                      },
                    },
                  },
                },
              },
            },
            400: {
              description: "Invalid query parameters.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["code", "message"],
                    properties: {
                      code: {
                        type: "string",
                        enum: ["VALIDATION_ERROR"],
                        description: "The error code.",
                        example: "VALIDATION_ERROR",
                      },
                      message: {
                        type: "string",
                        description: "Human-readable validation error message.",
                        example:
                          "[query.sortDirection] Invalid input: expected 'asc' | 'desc', received 'sideways'",
                      },
                    },
                  },
                  examples: {
                    validationError: {
                      summary: "Invalid query parameters",
                      value: {
                        code: "VALIDATION_ERROR",
                        message:
                          "[query.sortDirection] Invalid input: expected 'asc' | 'desc', received 'sideways'",
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    async (ctx) => {
      if (options.disabledEndpoints?.includes("listRoles")) {
        throw new APIError("NOT_FOUND")
      }

      const session = ctx.context.session

      ensureUserIsAdmin(session)

      const where: Where[] = []

      if (ctx.query?.searchValue) {
        where.push({
          field: ctx.query.searchField || "name",
          operator: ctx.query.searchOperator || "contains",
          value: ctx.query.searchValue,
        })
      }

      const roleFilters: Record<string, FilterFieldConfig> = {
        isActive: { field: "isActive", kind: "bool" },
        isSystem: { field: "isSystem", kind: "bool" },
        assignOnJoin: { field: "assignOnJoin", kind: "bool" },
        createdAt: { field: "createdAt", kind: "day" },
        createdFrom: { field: "createdAt", kind: "dateFrom" },
        createdTo: { field: "createdAt", kind: "dateTo" },
        updatedAt: { field: "updatedAt", kind: "day" },
        updatedFrom: { field: "updatedAt", kind: "dateFrom" },
        updatedTo: { field: "updatedAt", kind: "dateTo" },
      }

      where.push(...buildFilterWhere(ctx.query as Record<string, unknown>, roleFilters))

      const { limit, offset } = getPaginationParams(
        ctx.query?.limit,
        ctx.query?.offset,
        paginationConfig,
      )

      try {
        const roles = await ctx.context.adapter.findMany<Role>({
          model: "role",
          limit,
          offset,
          sortBy: ctx.query?.sortBy
            ? {
                field: ctx.query.sortBy,
                direction: ctx.query.sortDirection || "asc",
              }
            : undefined,
          where: where.length ? where : undefined,
        })

        const total = await ctx.context.adapter.count({
          model: "role",
          where: where.length ? where : undefined,
        })

        return ctx.json({
          data: { roles },
          total,
          limit,
          offset,
        })
      } catch {
        return ctx.json({
          data: { roles: [] },
          total: 0,
          limit,
          offset,
        })
      }
    },
  )
}

/**
 * ### Endpoint
 *
 * GET `/rbac/get-role`
 *
 * ### API Methods
 *
 * **server:**
 * `auth.api.rbacGetRole`
 *
 * **client:**
 * `authClient.rbac.getRole`
 */
export const rbacGetRole = <O extends RBACPluginOptions>(options: O) => {
  return createAuthEndpoint(
    "/rbac/get-role",
    {
      method: "GET",
      use: [rbacMiddleware],
      query: z.object({
        id: z.string().meta({
          description: "The id of the role.",
        }),
      }),
      metadata: {
        openapi: {
          operationId: "rbac.getRole",
          summary: "Get an existing role",
          description:
            "Get a single role by id, including its system flag, auto-assign setting and audit metadata.",
          parameters: [
            {
              name: "id",
              in: "query",
              required: true,
              description: "The id of the role.",
              schema: {
                type: "string",
                example: "role_8xKdMqQ2",
              },
            },
          ] satisfies OpenApiParameter[],
          responses: {
            200: {
              description: "Role",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      role: {
                        $ref: "#/components/schemas/Role",
                      },
                    },
                  },
                },
              },
            },
            404: {
              description: "Role not found",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      code: {
                        type: "string",
                        enum: ["ROLE_NOT_FOUND"],
                        description: "The error code.",
                        example: "ROLE_NOT_FOUND",
                      },
                      message: {
                        type: "string",
                        enum: [RBAC_ERROR_CODES.ROLE_NOT_FOUND.message],
                        description: "Human-readable error message.",
                        example: "Role not found.",
                      },
                    },
                  },
                  examples: {
                    roleNotFound: {
                      summary: "Role not found.",
                      value: {
                        code: "ROLE_NOT_FOUND",
                        message: "Role not found.",
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    async (ctx) => {
      if (options.disabledEndpoints?.includes("getRole")) {
        throw new APIError("NOT_FOUND")
      }

      const session = ctx.context.session

      ensureUserIsAdmin(session)

      const role = await ctx.context.adapter.findOne<Role>({
        model: "role",
        where: [
          {
            field: "id",
            value: ctx.query.id,
          },
        ],
      })

      if (!role) {
        throw APIError.from("NOT_FOUND", RBAC_ERROR_CODES.ROLE_NOT_FOUND)
      }

      return ctx.json({
        role,
      })
    },
  )
}

/**
 * ### Endpoint
 *
 * POST `/rbac/create-role`
 *
 * ### API Methods
 *
 * **server:**
 * `auth.api.rbacCreateRole`
 *
 * **client:**
 * `authClient.rbac.createRole`
 */
export const rbacCreateRole = <O extends RBACPluginOptions>(options: O) => {
  const validationOptions = createValidationOptions(options)

  return createAuthEndpoint(
    "/rbac/create-role",
    {
      method: "POST",
      use: [rbacMiddleware],
      body: z.object({
        name: z.string().trim().min(1).meta({
          description: "The name of the role.",
          example: "Editor",
        }),
        key: z.string().trim().min(1).meta({
          description: "The unique key for the role.",
          example: "editor",
        }),
        description: z.string().trim().min(1).meta({
          description: "The description of the role.",
          example: "Can edit content and manage their own posts.",
        }),
        permissionIds: z
          .array(z.string())
          .optional()
          .meta({
            description: "Optional array of permission IDs to assign to the role.",
            example: ["permission_2nQxLvK8", "permission_5fRtYmX4"],
          }),
        isActive: z.boolean().optional().meta({
          description: "Optional flag to set role active status. Defaults to true.",
          example: true,
        }),
        assignOnJoin: z.boolean().optional().meta({
          description:
            "Optional flag that makes this role auto-assigned to new users. Defaults to false.",
          example: false,
        }),
      }),
      metadata: {
        openapi: {
          operationId: "rbac.createRole",
          summary: "Create a new role",
          description:
            "Create a new role. Optionally assign a set of permissions to it in the same call.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    name: {
                      type: "string",
                      description: "The name of the role.",
                      example: "Editor",
                    },
                    key: {
                      type: "string",
                      description: "The unique key for the role.",
                      example: "editor",
                    },
                    description: {
                      type: "string",
                      description: "The description of the role.",
                      example: "Can edit content and manage their own posts.",
                    },
                    permissionIds: {
                      type: "array",
                      description:
                        "Optional array of permission IDs to assign to the role.",
                      items: { type: "string" },
                      example: ["permission_2nQxLvK8", "permission_5fRtYmX4"],
                    },
                    isActive: {
                      type: "boolean",
                      description:
                        "Optional flag to set role active status. Defaults to true.",
                      example: true,
                    },
                    assignOnJoin: {
                      type: "boolean",
                      description:
                        "Optional flag that makes this role auto-assigned to new users. Defaults to false.",
                      example: false,
                    },
                  },
                  required: ["name", "key", "description"],
                },
              },
            },
          },
          responses: {
            200: {
              description: "Role created successfully",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      role: {
                        $ref: "#/components/schemas/Role",
                      },
                    },
                  },
                },
              },
            },
            400: {
              description:
                "Role key already exists, batch size cap was exceeded or the key is invalid",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      code: {
                        type: "string",
                        enum: [
                          "ROLE_ALREADY_EXISTS",
                          "BATCH_TOO_LARGE",
                          "EMPTY_ROLE_KEY",
                          "INVALID_ROLE_KEY_LENGTH",
                          "INVALID_ROLE_KEY_FORMAT",
                        ],
                        description: "The error code.",
                        example: "ROLE_ALREADY_EXISTS",
                      },
                      message: {
                        type: "string",
                        enum: [
                          RBAC_ERROR_CODES.ROLE_ALREADY_EXISTS.message,
                          RBAC_ERROR_CODES.BATCH_TOO_LARGE.message,
                          RBAC_ERROR_CODES.EMPTY_ROLE_KEY.message,
                          RBAC_ERROR_CODES.INVALID_ROLE_KEY_LENGTH.message,
                          options.roleKeyErrorMessage ??
                            RBAC_ERROR_CODES.INVALID_ROLE_KEY_FORMAT.message,
                        ],
                        description:
                          "Human-readable error message. See `code` for the specific validation/conflict error.",
                        example: "Role with this key already exists.",
                      },
                      details: {
                        type: "object",
                        description:
                          "Present when code is BATCH_TOO_LARGE. Describes the array field that exceeded the `maxBatchAssignmentSize` cap.",
                        properties: {
                          ids: {
                            type: "string",
                            description: "The id array field that exceeded the cap.",
                            example: "permissionIds",
                          },
                          provided: {
                            type: "number",
                            description:
                              "Number of unique ids provided in the request.",
                            example: 15,
                          },
                          maxBatchAssignmentSize: {
                            type: "number",
                            description: "The configured cap that was exceeded.",
                            example: 10,
                          },
                        },
                      },
                    },
                  },
                  examples: {
                    roleAlreadyExists: {
                      summary: "Role with this key already exists.",
                      value: {
                        code: "ROLE_ALREADY_EXISTS",
                        message: "Role with this key already exists.",
                      },
                    },
                    batchTooLarge: {
                      summary: "Too many ids provided in a single request.",
                      value: {
                        code: "BATCH_TOO_LARGE",
                        message: "Too many ids provided in a single request.",
                        details: {
                          ids: "permissionIds",
                          provided: 15,
                          maxBatchAssignmentSize: 10,
                        },
                      },
                    },
                    emptyRoleKey: {
                      summary: "Role key cannot be empty.",
                      value: {
                        code: "EMPTY_ROLE_KEY",
                        message: "Role key cannot be empty.",
                      },
                    },
                    invalidRoleKeyLength: {
                      summary: "Role key length is outside the configured limits.",
                      value: {
                        code: "INVALID_ROLE_KEY_LENGTH",
                        message: "Role key length is outside the configured limits.",
                      },
                    },
                    invalidRoleKeyFormat: {
                      summary: "Role key does not match the configured format.",
                      value: {
                        code: "INVALID_ROLE_KEY_FORMAT",
                        message: "Role key does not match the configured format.",
                      },
                    },
                  },
                },
              },
            },
            404: {
              description: "Permission not found",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      code: {
                        type: "string",
                        enum: ["PERMISSION_NOT_FOUND"],
                        description: "The error code.",
                        example: "PERMISSION_NOT_FOUND",
                      },
                      message: {
                        type: "string",
                        enum: [RBAC_ERROR_CODES.PERMISSION_NOT_FOUND.message],
                        description: "Human-readable error message.",
                        example: "Permission not found.",
                      },
                      details: {
                        type: "object",
                        description:
                          "Present when code is PERMISSION_NOT_FOUND. The permission ids that were not found.",
                        properties: {
                          missingPermissionIds: {
                            type: "array",
                            description: "The permission ids that were not found.",
                            items: { type: "string" },
                            example: ["permission_zzZz9xQp"],
                          },
                        },
                      },
                    },
                  },
                  examples: {
                    permissionNotFound: {
                      summary: "Permission not found.",
                      value: {
                        code: "PERMISSION_NOT_FOUND",
                        message: "Permission not found.",
                        details: {
                          missingPermissionIds: ["permission_zzZz9xQp"],
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    async (ctx) => {
      if (options.disabledEndpoints?.includes("createRole")) {
        throw new APIError("NOT_FOUND")
      }

      const session = ctx.context.session

      ensureUserIsAdmin(session)

      const key = validateKey("role", ctx.body.key, validationOptions)

      // Check if role with the same key already exists
      const existingRole = await ctx.context.adapter.findOne<Role>({
        model: "role",
        where: [
          {
            field: "key",
            value: key,
          },
        ],
      })

      if (existingRole) {
        throw APIError.from("BAD_REQUEST", RBAC_ERROR_CODES.ROLE_ALREADY_EXISTS)
      }

      // Dedupe permission ids and enforce the batch size cap
      const permissionIds = ctx.body.permissionIds
        ? normalizeIdBatch(ctx.body.permissionIds, options, "permissionIds")
        : undefined

      // If permissionIds provided, validate they exist (single batched query)
      if (permissionIds && permissionIds.length > 0) {
        const missingPermissionIds = await findMissingIds(
          ctx.context.adapter,
          "permission",
          permissionIds,
        )

        if (missingPermissionIds.length > 0) {
          throw new APIError("NOT_FOUND", {
            code: RBAC_ERROR_CODES.PERMISSION_NOT_FOUND.code,
            message: RBAC_ERROR_CODES.PERMISSION_NOT_FOUND.message,
            details: { missingPermissionIds },
          })
        }
      }

      const role = await runInTransaction(ctx.context.adapter, async (db) => {
        const created = await db.create<RoleCreateInput, Role>({
          model: "role",
          data: {
            name: ctx.body.name,
            key,
            description: ctx.body.description,
            isActive: ctx.body.isActive ?? true,
            assignOnJoin: ctx.body.assignOnJoin ?? false,
            createdBy: session.user.email,
            updatedBy: session.user.email,
          },
        })

        // Assign permissions if provided, bounded so a large batch does not
        // open one connection per row
        if (permissionIds && permissionIds.length > 0) {
          await mapWithConcurrency(
            permissionIds,
            options.maxBatchWriteConcurrency ?? DEFAULT_WRITE_CONCURRENCY,
            (permissionId) =>
              db.create<RolePermissionCreateInput, RolePermission>({
                model: "rolePermission",
                data: {
                  roleId: created.id,
                  permissionId: permissionId,
                },
              }),
          )
        }

        return created
      })

      return ctx.json({
        role,
      })
    },
  )
}

/**
 * ### Endpoint
 *
 * POST `/rbac/clone-role`
 *
 * ### API Methods
 *
 * **server:**
 * `auth.api.rbacCloneRole`
 *
 * **client:**
 * `authClient.rbac.cloneRole`
 */
export const rbacCloneRole = <O extends RBACPluginOptions>(options: O) => {
  const validationOptions = createValidationOptions(options)

  return createAuthEndpoint(
    "/rbac/clone-role",
    {
      method: "POST",
      use: [rbacMiddleware],
      body: z.object({
        id: z.string().meta({
          description: "The id of the role to clone.",
          example: "role_8xKdMqQ2",
        }),
        name: z.string().meta({
          description: "The name of the cloned role.",
          example: "Editor (Copy)",
        }),
        key: z.string().meta({
          description: "The unique key for the cloned role.",
          example: "editor_copy",
        }),
        description: z.string().optional().meta({
          description: "Optional description of the cloned role.",
          example: "Same permissions as Editor, for staging.",
        }),
        isActive: z.boolean().optional().meta({
          description:
            "Optional flag to set role active status. Defaults to the source role value.",
          example: true,
        }),
        assignOnJoin: z.boolean().optional().meta({
          description:
            "Optional flag that makes the cloned role auto-assigned to new users. Defaults to the source role value.",
          example: false,
        }),
        copyPermissions: z.boolean().optional().default(true).meta({
          description:
            "Whether to copy the permissions from the source role. Defaults to true.",
          example: true,
        }),
        copyUsers: z.boolean().optional().default(true).meta({
          description:
            "Whether to copy the user assignments from the source role. Defaults to true.",
          example: true,
        }),
      }),
      metadata: {
        openapi: {
          operationId: "rbac.cloneRole",
          summary: "Clone an existing role",
          description:
            "Create a copy of an existing role, optionally copying its permissions.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    id: {
                      type: "string",
                      description: "The id of the role to clone.",
                      example: "role_8xKdMqQ2",
                    },
                    name: {
                      type: "string",
                      description: "The name of the cloned role.",
                      example: "Editor (Copy)",
                    },
                    key: {
                      type: "string",
                      description: "The unique key for the cloned role.",
                      example: "editor_copy",
                    },
                    description: {
                      type: "string",
                      description: "Optional description of the cloned role.",
                      example: "Same permissions as Editor, for staging.",
                    },
                    isActive: {
                      type: "boolean",
                      description:
                        "Optional flag to set role active status. Defaults to the source role value.",
                      example: true,
                    },
                    assignOnJoin: {
                      type: "boolean",
                      description:
                        "Optional flag that makes the cloned role auto-assigned to new users. Defaults to the source role value.",
                      example: false,
                    },
                    copyPermissions: {
                      type: "boolean",
                      description:
                        "Whether to copy the permissions from the source role. Defaults to true.",
                      example: true,
                    },
                    copyUsers: {
                      type: "boolean",
                      description:
                        "Whether to copy the user assignments from the source role. Defaults to true.",
                      example: true,
                    },
                  },
                  required: ["id", "name", "key"],
                },
              },
            },
          },
          responses: {
            200: {
              description: "Role cloned successfully",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      role: {
                        $ref: "#/components/schemas/Role",
                      },
                    },
                  },
                },
              },
            },
            404: {
              description: "Role, permission or user not found",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      code: {
                        type: "string",
                        enum: [
                          "ROLE_NOT_FOUND",
                          "PERMISSION_NOT_FOUND",
                          "USER_NOT_FOUND",
                        ],
                        description: "The error code.",
                        example: "ROLE_NOT_FOUND",
                      },
                      message: {
                        type: "string",
                        enum: [
                          RBAC_ERROR_CODES.ROLE_NOT_FOUND.message,
                          RBAC_ERROR_CODES.PERMISSION_NOT_FOUND.message,
                          RBAC_ERROR_CODES.USER_NOT_FOUND.message,
                        ],
                        description:
                          "Human-readable error message. `Role not found.` when the source role does not exist, `Permission not found.` when a permission to copy does not exist, `User not found.` when a user to copy does not exist.",
                        example: "Role not found.",
                      },
                      details: {
                        type: "object",
                        description:
                          "Present when code is PERMISSION_NOT_FOUND or USER_NOT_FOUND.",
                        properties: {
                          missingPermissionIds: {
                            type: "array",
                            description: "The permission ids that were not found.",
                            items: { type: "string" },
                            example: ["permission_zzZz9xQp"],
                          },
                          missingUserIds: {
                            type: "array",
                            description: "The user ids that were not found.",
                            items: { type: "string" },
                            example: ["user_zzZz9xQp"],
                          },
                        },
                      },
                    },
                  },
                  examples: {
                    roleNotFound: {
                      summary: "Role not found.",
                      value: {
                        code: "ROLE_NOT_FOUND",
                        message: "Role not found.",
                      },
                    },
                    permissionNotFound: {
                      summary: "Permission not found.",
                      value: {
                        code: "PERMISSION_NOT_FOUND",
                        message: "Permission not found.",
                        details: {
                          missingPermissionIds: ["permission_zzZz9xQp"],
                          missingUserIds: ["user_zzZz9xQp"],
                        },
                      },
                    },
                    userNotFound: {
                      summary: "User not found.",
                      value: {
                        code: "USER_NOT_FOUND",
                        message: "User not found.",
                      },
                    },
                  },
                },
              },
            },
            400: {
              description:
                "Role key already exists, the key is invalid, or the source role is a system role",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      code: {
                        type: "string",
                        enum: [
                          "ROLE_ALREADY_EXISTS",
                          "EMPTY_ROLE_KEY",
                          "INVALID_ROLE_KEY_LENGTH",
                          "INVALID_ROLE_KEY_FORMAT",
                          "CANNOT_CLONE_SYSTEM_ROLE",
                        ],
                        description: "The error code.",
                        example: "ROLE_ALREADY_EXISTS",
                      },
                      message: {
                        type: "string",
                        enum: [
                          RBAC_ERROR_CODES.ROLE_ALREADY_EXISTS.message,
                          RBAC_ERROR_CODES.EMPTY_ROLE_KEY.message,
                          RBAC_ERROR_CODES.INVALID_ROLE_KEY_LENGTH.message,
                          options.roleKeyErrorMessage ??
                            RBAC_ERROR_CODES.INVALID_ROLE_KEY_FORMAT.message,
                          RBAC_ERROR_CODES.CANNOT_CLONE_SYSTEM_ROLE.message,
                        ],
                        description:
                          "Human-readable error message. See `code` for the specific conflict/validation error.",
                        example: "Role with this key already exists.",
                      },
                    },
                  },
                  examples: {
                    roleAlreadyExists: {
                      summary: "Role with this key already exists.",
                      value: {
                        code: "ROLE_ALREADY_EXISTS",
                        message: "Role with this key already exists.",
                      },
                    },
                    cloneSystemRole: {
                      summary: "Cannot clone system role.",
                      value: {
                        code: "CANNOT_CLONE_SYSTEM_ROLE",
                        message: "Cannot clone system role.",
                      },
                    },
                    emptyRoleKey: {
                      summary: "Role key cannot be empty.",
                      value: {
                        code: "EMPTY_ROLE_KEY",
                        message: "Role key cannot be empty.",
                      },
                    },
                    invalidRoleKeyLength: {
                      summary: "Role key length is outside the configured limits.",
                      value: {
                        code: "INVALID_ROLE_KEY_LENGTH",
                        message: "Role key length is outside the configured limits.",
                      },
                    },
                    invalidRoleKeyFormat: {
                      summary: "Role key does not match the configured format.",
                      value: {
                        code: "INVALID_ROLE_KEY_FORMAT",
                        message: "Role key does not match the configured format.",
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    async (ctx) => {
      if (options.disabledEndpoints?.includes("cloneRole")) {
        throw new APIError("NOT_FOUND")
      }

      const session = ctx.context.session

      ensureUserIsAdmin(session)

      // Find the source role
      const sourceRole = await ctx.context.adapter.findOne<Role>({
        model: "role",
        where: [
          {
            field: "id",
            value: ctx.body.id,
          },
        ],
      })

      if (!sourceRole) {
        throw APIError.from("NOT_FOUND", RBAC_ERROR_CODES.ROLE_NOT_FOUND)
      }

      if (sourceRole.isSystem) {
        throw APIError.from("BAD_REQUEST", RBAC_ERROR_CODES.CANNOT_CLONE_SYSTEM_ROLE)
      }

      // Validate the new role key
      const key = validateKey("role", ctx.body.key, validationOptions)

      // Check if a role with the same key already exists
      const existingRole = await ctx.context.adapter.findOne<Role>({
        model: "role",
        where: [
          {
            field: "key",
            value: key,
          },
        ],
      })

      if (existingRole) {
        throw APIError.from("BAD_REQUEST", RBAC_ERROR_CODES.ROLE_ALREADY_EXISTS)
      }

      // Gather permissions to copy from the source role
      let permissionIds: string[] = []
      if (ctx.body.copyPermissions) {
        const rolePermissions = await ctx.context.adapter.findMany<RolePermission>({
          model: "rolePermission",
          where: [
            {
              field: "roleId",
              value: sourceRole.id,
            },
          ],
        })

        permissionIds = dedupeIds(rolePermissions.map((rp) => rp.permissionId))

        // Validate permissions exist (single batched query)
        const missingPermissionIds = await findMissingIds(
          ctx.context.adapter,
          "permission",
          permissionIds,
        )

        if (missingPermissionIds.length > 0) {
          throw new APIError("NOT_FOUND", {
            code: RBAC_ERROR_CODES.PERMISSION_NOT_FOUND.code,
            message: RBAC_ERROR_CODES.PERMISSION_NOT_FOUND.message,
            details: { missingPermissionIds },
          })
        }
      }

      // Gather users to copy from the source role
      let userIds: string[] = []
      if (ctx.body.copyUsers) {
        const userRoles = await ctx.context.adapter.findMany<UserRole>({
          model: "userRole",
          where: [
            {
              field: "roleId",
              value: sourceRole.id,
            },
          ],
        })

        userIds = dedupeIds(userRoles.map((ur) => ur.userId))

        // Validate users exist (single batched query)
        const missingUserIds = await findMissingIds(
          ctx.context.adapter,
          "user",
          userIds,
        )

        if (missingUserIds.length > 0) {
          throw new APIError("NOT_FOUND", {
            code: RBAC_ERROR_CODES.USER_NOT_FOUND.code,
            message: RBAC_ERROR_CODES.USER_NOT_FOUND.message,
            details: { missingUserIds },
          })
        }
      }

      // Create the cloned role together with its copied assignments, so a
      // failure part-way through never leaves a half-copied role behind
      const role = await runInTransaction(ctx.context.adapter, async (db) => {
        const created = await db.create<RoleCreateInput, Role>({
          model: "role",
          data: {
            name: ctx.body.name,
            key,
            description: ctx.body.description ?? sourceRole.description,
            isActive: ctx.body.isActive ?? sourceRole.isActive,
            assignOnJoin: ctx.body.assignOnJoin ?? sourceRole.assignOnJoin,
            createdBy: session.user.email,
            updatedBy: session.user.email,
          },
        })

        const writeLimit = options.maxBatchWriteConcurrency ?? DEFAULT_WRITE_CONCURRENCY

        // Copy permissions to the cloned role
        if (permissionIds.length > 0) {
          await mapWithConcurrency(permissionIds, writeLimit, (permissionId) =>
            db.create<RolePermissionCreateInput, RolePermission>({
              model: "rolePermission",
              data: {
                roleId: created.id,
                permissionId: permissionId,
              },
            }),
          )
        }

        // Copy user assignments to the cloned role
        if (userIds.length > 0) {
          await mapWithConcurrency(userIds, writeLimit, (userId) =>
            db.create<UserRoleCreateInput, UserRole>({
              model: "userRole",
              data: {
                roleId: created.id,
                userId: userId,
              },
            }),
          )
        }

        return created
      })

      return ctx.json({
        role,
      })
    },
  )
}

/**
 * ### Endpoint
 *
 * POST `/rbac/update-role`
 *
 * ### API Methods
 *
 * **server:**
 * `auth.api.rbacUpdateRole`
 *
 * **client:**
 * `authClient.rbac.updateRole`
 */
export const rbacUpdateRole = <O extends RBACPluginOptions>(options: O) => {
  const validationOptions = createValidationOptions(options)

  return createAuthEndpoint(
    "/rbac/update-role",
    {
      method: "POST",
      use: [rbacMiddleware],
      body: z.object({
        id: z.string().meta({
          description: "The id of the role to update.",
          example: "role_8xKdMqQ2",
        }),
        name: z.string().trim().min(1).optional().meta({
          description: "The new name of the role.",
          example: "Content Editor",
        }),
        key: z.string().trim().min(1).optional().meta({
          description: "The new key for the role.",
          example: "content_editor",
        }),
        description: z.string().trim().min(1).optional().meta({
          description: "The new description of the role.",
          example: "Edits and publishes content.",
        }),
        isActive: z.boolean().optional().meta({
          description: "Optional flag to set role active status.",
          example: true,
        }),
        assignOnJoin: z.boolean().optional().meta({
          description: "Optional flag that makes this role auto-assigned to new users.",
          example: false,
        }),
        permissionIds: z
          .array(z.string())
          .optional()
          .meta({
            description:
              "Optional array of permission IDs to replace current permissions.",
            example: ["permission_2nQxLvK8", "permission_5fRtYmX4"],
          }),
        userIds: z
          .array(z.string())
          .optional()
          .meta({
            description:
              "Optional array of user IDs to replace current users assigned to this role.",
            example: ["user_9mQGfY2Z", "user_2pQkLmW6"],
          }),
      }),
      metadata: {
        openapi: {
          operationId: "rbac.updateRole",
          summary: "Update an existing role",
          description:
            "Update an existing role. When `permissionIds` or `userIds` are provided they replace the current assignments of the role.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    id: {
                      type: "string",
                      description: "The id of the role to update.",
                      example: "role_8xKdMqQ2",
                    },
                    name: {
                      type: "string",
                      description: "The new name of the role.",
                      example: "Content Editor",
                    },
                    key: {
                      type: "string",
                      description: "The new key for the role.",
                      example: "content_editor",
                    },
                    description: {
                      type: "string",
                      description: "The new description of the role.",
                      example: "Edits and publishes content.",
                    },
                    isActive: {
                      type: "boolean",
                      description: "Optional flag to set role active status.",
                      example: true,
                    },
                    assignOnJoin: {
                      type: "boolean",
                      description:
                        "Optional flag that makes this role auto-assigned to new users.",
                      example: false,
                    },
                    permissionIds: {
                      type: "array",
                      description:
                        "Optional array of permission IDs to replace current permissions.",
                      items: { type: "string" },
                      example: ["permission_2nQxLvK8", "permission_5fRtYmX4"],
                    },
                    userIds: {
                      type: "array",
                      description:
                        "Optional array of user IDs to replace current users assigned to this role.",
                      items: { type: "string" },
                      example: ["user_9mQGfY2Z", "user_2pQkLmW6"],
                    },
                  },
                  required: ["id"],
                },
              },
            },
          },
          responses: {
            200: {
              description: "Role updated successfully",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      role: {
                        $ref: "#/components/schemas/Role",
                      },
                    },
                  },
                },
              },
            },
            404: {
              description: "Role, permission or user not found",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      code: {
                        type: "string",
                        enum: [
                          "ROLE_NOT_FOUND",
                          "PERMISSION_NOT_FOUND",
                          "USER_NOT_FOUND",
                        ],
                        description: "The error code.",
                        example: "ROLE_NOT_FOUND",
                      },
                      message: {
                        type: "string",
                        enum: [
                          RBAC_ERROR_CODES.ROLE_NOT_FOUND.message,
                          RBAC_ERROR_CODES.PERMISSION_NOT_FOUND.message,
                          RBAC_ERROR_CODES.USER_NOT_FOUND.message,
                        ],
                        description:
                          "Human-readable error message. `Role not found.` when the source role does not exist, `Permission not found.` when a permission to copy does not exist, `User not found.` when a user to copy does not exist.",
                        example: "Role not found.",
                      },
                      details: {
                        type: "object",
                        description:
                          "Present when code is PERMISSION_NOT_FOUND or USER_NOT_FOUND.",
                        properties: {
                          missingPermissionIds: {
                            type: "array",
                            description: "The permission ids that were not found.",
                            items: { type: "string" },
                            example: ["permission_zzZz9xQp"],
                          },
                          missingUserIds: {
                            type: "array",
                            description: "The user ids that were not found.",
                            items: { type: "string" },
                            example: ["user_zzZz9xQp"],
                          },
                        },
                      },
                    },
                  },
                  examples: {
                    roleNotFound: {
                      summary: "Role not found.",
                      value: {
                        code: "ROLE_NOT_FOUND",
                        message: "Role not found.",
                      },
                    },
                    permissionNotFound: {
                      summary: "Permission not found.",
                      value: {
                        code: "PERMISSION_NOT_FOUND",
                        message: "Permission not found.",
                        details: {
                          missingPermissionIds: ["permission_zzZz9xQp"],
                          missingUserIds: ["user_zzZz9xQp"],
                        },
                      },
                    },
                    userNotFound: {
                      summary: "User not found.",
                      value: {
                        code: "USER_NOT_FOUND",
                        message: "User not found.",
                      },
                    },
                  },
                },
              },
            },
            400: {
              description:
                "Role key already exists, batch size cap was exceeded, the role is a system entity or the key is invalid",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      code: {
                        type: "string",
                        enum: [
                          "ROLE_ALREADY_EXISTS",
                          "BATCH_TOO_LARGE",
                          "CANNOT_MODIFY_SYSTEM_ROLE",
                          "EMPTY_ROLE_KEY",
                          "INVALID_ROLE_KEY_LENGTH",
                          "INVALID_ROLE_KEY_FORMAT",
                        ],
                        description: "The error code.",
                        example: "ROLE_ALREADY_EXISTS",
                      },
                      message: {
                        type: "string",
                        enum: [
                          RBAC_ERROR_CODES.ROLE_ALREADY_EXISTS.message,
                          RBAC_ERROR_CODES.BATCH_TOO_LARGE.message,
                          RBAC_ERROR_CODES.CANNOT_MODIFY_SYSTEM_ROLE.message,
                          RBAC_ERROR_CODES.EMPTY_ROLE_KEY.message,
                          RBAC_ERROR_CODES.INVALID_ROLE_KEY_LENGTH.message,
                          options.roleKeyErrorMessage ??
                            RBAC_ERROR_CODES.INVALID_ROLE_KEY_FORMAT.message,
                        ],
                        description:
                          "Human-readable error message. See `code` for the specific conflict/validation error.",
                        example: "Role with this key already exists.",
                      },
                      details: {
                        type: "object",
                        description:
                          "Present when code is BATCH_TOO_LARGE. Describes the array field that exceeded the `maxBatchAssignmentSize` cap.",
                        properties: {
                          ids: {
                            type: "string",
                            description: "The id array field that exceeded the cap.",
                            example: "permissionIds",
                          },
                          provided: {
                            type: "number",
                            description:
                              "Number of unique ids provided in the request.",
                            example: 15,
                          },
                          maxBatchAssignmentSize: {
                            type: "number",
                            description: "The configured cap that was exceeded.",
                            example: 10,
                          },
                        },
                      },
                    },
                  },
                  examples: {
                    roleAlreadyExists: {
                      summary: "Role with this key already exists.",
                      value: {
                        code: "ROLE_ALREADY_EXISTS",
                        message: "Role with this key already exists.",
                      },
                    },
                    batchTooLarge: {
                      summary: "Too many ids provided in a single request.",
                      value: {
                        code: "BATCH_TOO_LARGE",
                        message: "Too many ids provided in a single request.",
                        details: {
                          ids: "permissionIds",
                          provided: 15,
                          maxBatchAssignmentSize: 10,
                        },
                      },
                    },
                    cannotModifySystemRole: {
                      summary: "Cannot modify system role.",
                      value: {
                        code: "CANNOT_MODIFY_SYSTEM_ROLE",
                        message: "Cannot modify system role.",
                      },
                    },
                    emptyRoleKey: {
                      summary: "Role key cannot be empty.",
                      value: {
                        code: "EMPTY_ROLE_KEY",
                        message: "Role key cannot be empty.",
                      },
                    },
                    invalidRoleKeyLength: {
                      summary: "Role key length is outside the configured limits.",
                      value: {
                        code: "INVALID_ROLE_KEY_LENGTH",
                        message: "Role key length is outside the configured limits.",
                      },
                    },
                    invalidRoleKeyFormat: {
                      summary: "Role key does not match the configured format.",
                      value: {
                        code: "INVALID_ROLE_KEY_FORMAT",
                        message: "Role key does not match the configured format.",
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    async (ctx) => {
      if (options.disabledEndpoints?.includes("updateRole")) {
        throw new APIError("NOT_FOUND")
      }

      const session = ctx.context.session

      ensureUserIsAdmin(session)

      const key =
        ctx.body.key !== undefined
          ? validateKey("role", ctx.body.key, validationOptions)
          : undefined

      // Check if role exists
      const existingRole = await ctx.context.adapter.findOne<Role>({
        model: "role",
        where: [
          {
            field: "id",
            value: ctx.body.id,
          },
        ],
      })

      if (!existingRole) {
        throw APIError.from("NOT_FOUND", RBAC_ERROR_CODES.ROLE_NOT_FOUND)
      }

      if (existingRole.isSystem) {
        const mode = resolveSystemProtectionMode(options)
        // Only user membership (userIds) is always allowed on system roles; the
        // rest of the entity definition (name, description, key, isActive,
        // assignOnJoin) and the permission set are immutable.
        const protectedFieldChange =
          (key !== undefined && key !== existingRole.key) ||
          (ctx.body.isActive !== undefined &&
            ctx.body.isActive !== existingRole.isActive) ||
          (ctx.body.assignOnJoin !== undefined &&
            ctx.body.assignOnJoin !== existingRole.assignOnJoin) ||
          ctx.body.permissionIds !== undefined
        const metadataChange =
          ctx.body.name !== undefined || ctx.body.description !== undefined

        if (protectedFieldChange || (mode === "strict" && metadataChange)) {
          throw APIError.from("BAD_REQUEST", RBAC_ERROR_CODES.CANNOT_MODIFY_SYSTEM_ROLE)
        }
      }

      // If updating key, check if new key already exists
      if (key && key !== existingRole.key) {
        const duplicateRole = await ctx.context.adapter.findOne<Role>({
          model: "role",
          where: [
            {
              field: "key",
              value: key,
            },
          ],
        })

        if (duplicateRole) {
          throw APIError.from("BAD_REQUEST", RBAC_ERROR_CODES.ROLE_ALREADY_EXISTS)
        }
      }

      // Dedupe ids and enforce the batch size cap
      const permissionIds = ctx.body.permissionIds
        ? normalizeIdBatch(ctx.body.permissionIds, options, "permissionIds")
        : undefined
      const userIds = ctx.body.userIds
        ? normalizeIdBatch(ctx.body.userIds, options, "userIds")
        : undefined

      // If permissionIds provided, validate they exist (single batched query)
      if (permissionIds) {
        const missingPermissionIds = await findMissingIds(
          ctx.context.adapter,
          "permission",
          permissionIds,
        )

        if (missingPermissionIds.length > 0) {
          throw new APIError("NOT_FOUND", {
            code: RBAC_ERROR_CODES.PERMISSION_NOT_FOUND.code,
            message: RBAC_ERROR_CODES.PERMISSION_NOT_FOUND.message,
            details: { missingPermissionIds },
          })
        }
      }

      // If userIds provided, validate they exist (single batched query)
      if (userIds) {
        const missingUserIds = await findMissingIds(
          ctx.context.adapter,
          "user",
          userIds,
        )

        if (missingUserIds.length > 0) {
          throw new APIError("NOT_FOUND", {
            code: RBAC_ERROR_CODES.USER_NOT_FOUND.code,
            message: RBAC_ERROR_CODES.USER_NOT_FOUND.message,
            details: { missingUserIds },
          })
        }
      }

      // Update the role and its assignments atomically, so a failure part-way
      // through never leaves a half-applied diff behind
      const updatedRole = await runInTransaction(ctx.context.adapter, async (db) => {
        const updated = await db.update<Role>({
          model: "role",
          where: [
            {
              field: "id",
              value: ctx.body.id,
            },
          ],
          update: {
            ...(ctx.body.name !== undefined && { name: ctx.body.name }),
            ...(key !== undefined && { key }),
            ...(ctx.body.description !== undefined && {
              description: ctx.body.description,
            }),
            ...(ctx.body.isActive !== undefined && {
              isActive: ctx.body.isActive,
            }),
            ...(ctx.body.assignOnJoin !== undefined && {
              assignOnJoin: ctx.body.assignOnJoin,
            }),
            updatedAt: new Date(),
            updatedBy: session.user.email,
          },
        })

        const writeLimit = options.maxBatchWriteConcurrency ?? DEFAULT_WRITE_CONCURRENCY

        // Update permissions if provided (incremental update). The current set
        // is read inside the transaction so the diff is computed against the
        // same snapshot as the writes
        if (permissionIds !== undefined) {
          const currentPermissions = await db.findMany<RolePermission>({
            model: "rolePermission",
            where: [
              {
                field: "roleId",
                value: ctx.body.id,
              },
            ],
          })

          const currentPermissionIds = new Set(
            currentPermissions.map((rp) => rp.permissionId),
          )
          const newPermissionIds = new Set(permissionIds)

          // Find permissions to delete (exist in current but not in new)
          const toDelete = currentPermissions.filter(
            (rp) => !newPermissionIds.has(rp.permissionId),
          )

          // Find permissions to add (exist in new but not in current)
          const toAdd = permissionIds.filter(
            (permissionId) => !currentPermissionIds.has(permissionId),
          )

          // Delete removed permissions in a single statement
          if (toDelete.length > 0) {
            await db.deleteMany({
              model: "rolePermission",
              where: [
                {
                  field: "id",
                  operator: "in",
                  value: toDelete.map((rp) => rp.id),
                },
              ],
            })
          }

          // Create new permissions, bounded so a large batch does not open
          // one connection per row
          if (toAdd.length > 0) {
            await mapWithConcurrency(toAdd, writeLimit, (permissionId) =>
              db.create<RolePermissionCreateInput, RolePermission>({
                model: "rolePermission",
                data: {
                  roleId: ctx.body.id,
                  permissionId: permissionId,
                },
              }),
            )
          }
        }

        // Update users if provided (incremental update)
        if (userIds !== undefined) {
          const currentUserRoles = await db.findMany<UserRole>({
            model: "userRole",
            where: [
              {
                field: "roleId",
                value: ctx.body.id,
              },
            ],
          })

          const currentUserIds = new Set(currentUserRoles.map((ur) => ur.userId))
          const newUserIds = new Set(userIds)

          // Find users to remove (exist in current but not in new)
          const toDelete = currentUserRoles.filter((ur) => !newUserIds.has(ur.userId))

          // Find users to add (exist in new but not in current)
          const toAdd = userIds.filter((userId) => !currentUserIds.has(userId))

          // Delete removed user-role assignments in a single statement
          if (toDelete.length > 0) {
            await db.deleteMany({
              model: "userRole",
              where: [
                {
                  field: "id",
                  operator: "in",
                  value: toDelete.map((ur) => ur.id),
                },
              ],
            })
          }

          // Create new user-role assignments, bounded so a large batch does
          // not open one connection per row
          if (toAdd.length > 0) {
            await mapWithConcurrency(toAdd, writeLimit, (userId) =>
              db.create<UserRoleCreateInput, UserRole>({
                model: "userRole",
                data: {
                  userId: userId,
                  roleId: ctx.body.id,
                },
              }),
            )
          }
        }

        return updated
      })

      return ctx.json({
        role: updatedRole,
      })
    },
  )
}

/**
 * ### Endpoint
 *
 * POST `/rbac/delete-role`
 *
 * ### API Methods
 *
 * **server:**
 * `auth.api.rbacDeleteRole`
 *
 * **client:**
 * `authClient.rbac.deleteRole`
 */
export const rbacDeleteRole = <O extends RBACPluginOptions>(options: O) => {
  return createAuthEndpoint(
    "/rbac/delete-role",
    {
      method: "POST",
      use: [rbacMiddleware],
      body: z.object({
        id: z.string().meta({
          description: "The id of the role to delete.",
          example: "role_8xKdMqQ2",
        }),
        skipAssignmentCheck: z.boolean().optional().meta({
          description:
            "Skips the assignment check and deletes the role even if it is assigned to users. Defaults to false.",
          example: false,
        }),
      }),
      metadata: {
        openapi: {
          operationId: "rbac.deleteRole",
          summary: "Delete a role",
          description:
            "Delete a role after cleaning up its permission and user assignments. System roles cannot be deleted, and roles with assigned users are rejected with `CANNOT_DELETE_ASSIGNED_ROLE` unless `skipAssignmentCheck` is true.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    id: {
                      type: "string",
                      description: "The id of the role to delete.",
                      example: "role_8xKdMqQ2",
                    },
                    skipAssignmentCheck: {
                      type: "boolean",
                      description:
                        "Skips the assignment check and deletes the role even if it is assigned to users. Defaults to false.",
                      example: false,
                    },
                  },
                  required: ["id"],
                },
              },
            },
          },
          responses: {
            200: {
              description: "Role deleted successfully",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      success: {
                        type: "boolean",
                        description: "Whether the operation succeeded.",
                        example: true,
                      },
                      message: {
                        type: "string",
                        enum: ["Role deleted successfully"],
                        description:
                          "Human-readable result. Always `Role deleted successfully`.",
                        example: "Role deleted successfully",
                      },
                    },
                  },
                  examples: {
                    deleted: {
                      summary: "Role deleted",
                      value: {
                        success: true,
                        message: "Role deleted successfully",
                      },
                    },
                  },
                },
              },
            },
            404: {
              description: "Role not found",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      code: {
                        type: "string",
                        enum: ["ROLE_NOT_FOUND"],
                        description: "The error code.",
                        example: "ROLE_NOT_FOUND",
                      },
                      message: {
                        type: "string",
                        enum: [RBAC_ERROR_CODES.ROLE_NOT_FOUND.message],
                        description: "Human-readable error message.",
                        example: "Role not found.",
                      },
                    },
                  },
                  examples: {
                    roleNotFound: {
                      summary: "Role not found.",
                      value: {
                        code: "ROLE_NOT_FOUND",
                        message: "Role not found.",
                      },
                    },
                  },
                },
              },
            },
            400: {
              description:
                "Role is a system entity or is assigned to users and the assignment check was not skipped",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      code: {
                        type: "string",
                        enum: [
                          "CANNOT_DELETE_SYSTEM_ROLE",
                          "CANNOT_DELETE_ASSIGNED_ROLE",
                        ],
                        description: "The error code.",
                        example: "CANNOT_DELETE_ASSIGNED_ROLE",
                      },
                      message: {
                        type: "string",
                        enum: [
                          RBAC_ERROR_CODES.CANNOT_DELETE_SYSTEM_ROLE.message,
                          RBAC_ERROR_CODES.CANNOT_DELETE_ASSIGNED_ROLE.message,
                        ],
                        description:
                          "Human-readable error message. `Cannot delete system role.` for system entities, `Cannot delete role that is assigned to users.` when the role still has users and the check was not skipped.",
                        example: "Cannot delete role that is assigned to users.",
                      },
                      details: {
                        type: "object",
                        description:
                          "Present when code is CANNOT_DELETE_ASSIGNED_ROLE.",
                        properties: {
                          assignedUsers: {
                            type: "number",
                            description: "The number of users assigned to the role.",
                            example: 4,
                          },
                        },
                      },
                    },
                  },
                  examples: {
                    cannotDeleteSystemRole: {
                      summary: "Cannot delete system role.",
                      value: {
                        code: "CANNOT_DELETE_SYSTEM_ROLE",
                        message: "Cannot delete system role.",
                      },
                    },
                    cannotDeleteAssignedRole: {
                      summary: "Cannot delete role that is assigned to users.",
                      value: {
                        code: "CANNOT_DELETE_ASSIGNED_ROLE",
                        message: "Cannot delete role that is assigned to users.",
                        details: {
                          assignedUsers: 4,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    async (ctx) => {
      if (options.disabledEndpoints?.includes("deleteRole")) {
        throw new APIError("NOT_FOUND")
      }

      const session = ctx.context.session

      ensureUserIsAdmin(session)

      // Check if role exists
      const existingRole = await ctx.context.adapter.findOne<Role>({
        model: "role",
        where: [
          {
            field: "id",
            value: ctx.body.id,
          },
        ],
      })

      if (!existingRole) {
        throw APIError.from("NOT_FOUND", RBAC_ERROR_CODES.ROLE_NOT_FOUND)
      }

      if (existingRole.isSystem) {
        throw APIError.from("BAD_REQUEST", RBAC_ERROR_CODES.CANNOT_DELETE_SYSTEM_ROLE)
      }

      // If not skipping the check, block deletion when the role is assigned to users
      if (!ctx.body.skipAssignmentCheck) {
        const assignedUsers = await ctx.context.adapter.count({
          model: "userRole",
          where: [{ field: "roleId", value: ctx.body.id }],
        })

        if (assignedUsers > 0) {
          throw new APIError("BAD_REQUEST", {
            code: RBAC_ERROR_CODES.CANNOT_DELETE_ASSIGNED_ROLE.code,
            message: RBAC_ERROR_CODES.CANNOT_DELETE_ASSIGNED_ROLE.message,
            details: { assignedUsers },
          })
        }
      }

      // The join rows go first, so a failure deleting the role itself would
      // leave a role with no permissions and no users. Wrapped in a
      // transaction so that failure rolls the join rows back.
      await runInTransaction(ctx.context.adapter, async (db) => {
        // Delete associated role-permission mappings to avoid orphans
        await db.deleteMany({
          model: "rolePermission",
          where: [{ field: "roleId", value: ctx.body.id }],
        })

        // Delete associated user-role mappings to avoid orphans
        await db.deleteMany({
          model: "userRole",
          where: [{ field: "roleId", value: ctx.body.id }],
        })

        // Delete role
        await db.delete({
          model: "role",
          where: [
            {
              field: "id",
              value: ctx.body.id,
            },
          ],
        })
      })

      return ctx.json({
        success: true,
        message: "Role deleted successfully",
      })
    },
  )
}

/**
 * ### Endpoint
 *
 * GET `/rbac/get-roles-options`
 *
 * ### API Methods
 *
 * **server:**
 * `auth.api.rbacGetRolesOptions`
 *
 * **client:**
 * `authClient.rbac.getRolesOptions`
 */
export const rbacGetRolesOptions = <O extends RBACPluginOptions>(options: O) => {
  const paginationConfig = createPaginationConfig(options)

  return createAuthEndpoint(
    "/rbac/get-roles-options",
    {
      method: "GET",
      use: [rbacMiddleware],
      query: z.object({
        onlyActive: z.stringbool().or(z.boolean()).optional().default(true).meta({
          description: "Filter to return only active roles. Defaults to true.",
        }),
        search: z.string().optional().meta({
          description: "Search term to filter roles by name or key.",
        }),
        limit: z
          .string()
          .transform((val) => parseInt(val, 10))
          .or(z.number())
          .optional()
          .meta({
            description: "Maximum number of results to return.",
          }),
        sortBy: sortByRole,
        sortDirection,
      }),
      metadata: {
        openapi: {
          operationId: "rbac.getRolesOptions",
          summary: "Get roles as select options",
          description:
            "Get roles formatted as value/label pairs for select components. Supports search, limit and sorting parameters.",
          parameters: [
            {
              name: "onlyActive",
              in: "query",
              description:
                "Filter to return only active roles. Accepts a boolean (true/1/yes/on, false/0/no/off). Defaults to true.",
              schema: {
                type: "string",
              },
              examples: {
                active: { value: "true" },
                all: { value: "false" },
              },
            },
            {
              name: "search",
              in: "query",
              description: "Search term to filter roles by name or key.",
              schema: {
                type: "string",
                example: "admin",
              },
            },
            {
              name: "limit",
              in: "query",
              description: "Maximum number of results to return.",
              schema: {
                type: "integer",
                example: "10",
              },
            },
            {
              name: "sortBy",
              in: "query",
              description:
                "The role field to sort by. Allowed: id, name, key, isActive, isSystem, assignOnJoin, createdAt, updatedAt, createdBy, updatedBy.",
              schema: {
                type: "string",
                enum: [
                  "id",
                  "name",
                  "key",
                  "isActive",
                  "isSystem",
                  "assignOnJoin",
                  "createdAt",
                  "updatedAt",
                  "createdBy",
                  "updatedBy",
                ],
              },
              examples: {
                name: { value: "name" },
                key: { value: "key" },
                isSystem: { value: "isSystem" },
                assignOnJoin: { value: "assignOnJoin" },
                createdAt: { value: "createdAt" },
              },
            },
            {
              name: "sortDirection",
              in: "query",
              description: "The direction to sort by. Defaults to asc.",
              schema: {
                type: "string",
                enum: ["asc", "desc"],
              },
              examples: {
                asc: { value: "asc" },
                desc: { value: "desc" },
              },
            },
          ] satisfies OpenApiParameter[],
          responses: {
            200: {
              description: "Successfully retrieved roles options",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      options: {
                        type: "array",
                        description: "The roles that matched the filters.",
                        items: {
                          type: "object",
                          required: ["value", "label"],
                          properties: {
                            value: {
                              type: "string",
                              description: "Role ID",
                              example: "role_8xKdMqQ2",
                            },
                            label: {
                              type: "string",
                              description: "Role name",
                              example: "Administrator",
                            },
                            key: {
                              type: "string",
                              description: "Role key",
                              example: "admin",
                            },
                            isSystem: {
                              type: "boolean",
                              description:
                                "Whether the role is a system entity. System roles cannot be modified.",
                              example: true,
                            },
                          },
                        },
                      },
                    },
                    required: ["options"],
                  },
                  examples: {
                    withResults: {
                      summary: "Successful response with roles",
                      value: {
                        options: [
                          {
                            value: "role_8xKdMqQ2",
                            label: "Administrator",
                            key: "admin",
                            isSystem: true,
                          },
                          {
                            value: "role_7jOpYz83",
                            label: "Editor",
                            key: "editor",
                            isSystem: false,
                          },
                          {
                            value: "role_9lVnPqR4",
                            label: "Viewer",
                            key: "viewer",
                            isSystem: false,
                          },
                        ],
                      },
                    },
                    emptyResults: {
                      summary: "No roles found",
                      value: {
                        options: [],
                      },
                    },
                    searchFiltered: {
                      summary: "Filtered by search term",
                      value: {
                        options: [
                          {
                            value: "role_8xKdMqQ2",
                            label: "Administrator",
                            key: "admin",
                          },
                          {
                            value: "role_7jOpYz83",
                            label: "Admin Assistant",
                            key: "admin_assistant",
                          },
                        ],
                      },
                    },
                  },
                },
              },
            },
            400: {
              description: "Invalid query parameters.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["code", "message"],
                    properties: {
                      code: {
                        type: "string",
                        enum: ["VALIDATION_ERROR"],
                        description: "The error code.",
                        example: "VALIDATION_ERROR",
                      },
                      message: {
                        type: "string",
                        description: "Human-readable validation error message.",
                        example:
                          "[query.sortDirection] Invalid input: expected 'asc' | 'desc', received 'sideways'",
                      },
                    },
                  },
                  examples: {
                    validationError: {
                      summary: "Invalid query parameters",
                      value: {
                        code: "VALIDATION_ERROR",
                        message:
                          "[query.sortDirection] Invalid input: expected 'asc' | 'desc', received 'sideways'",
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    async (ctx) => {
      if (options.disabledEndpoints?.includes("getRolesOptions")) {
        throw new APIError("NOT_FOUND")
      }

      const session = ctx.context.session

      ensureUserIsAdmin(session)

      const where: Where[] = []

      if (ctx.query?.onlyActive) {
        where.push({
          field: "isActive",
          value: true,
        })
      }

      const search = ctx.query?.search?.trim()
      if (search) {
        where.push(
          {
            field: "name",
            operator: "contains",
            value: search,
            connector: "OR",
          },
          {
            field: "key",
            operator: "contains",
            value: search,
            connector: "OR",
          },
        )
      }

      // Move the search term and limit down to the database
      const { limit } = getPaginationParams(
        ctx.query?.limit,
        undefined,
        paginationConfig,
      )

      try {
        const filteredRoles = await ctx.context.adapter.findMany<Role>({
          model: "role",
          where: where.length ? where : undefined,
          limit,
          select: ["id", "name", "key", "isSystem", "assignOnJoin"],
          sortBy: {
            field: ctx.query?.sortBy || "name",
            direction: ctx.query?.sortDirection || "asc",
          },
        })

        const options = filteredRoles.map((role) => ({
          value: role.id,
          label: role.name,
          key: role.key,
          isSystem: role.isSystem,
        }))

        return ctx.json({
          options,
        })
      } catch {
        return ctx.json({
          options: [],
        })
      }
    },
  )
}

/**
 * ### Endpoint
 *
 * GET `/rbac/get-role-permissions`
 *
 * ### API Methods
 *
 * **server:**
 * `auth.api.rbacGetRolePermissions`
 *
 * **client:**
 * `authClient.rbac.getRolePermissions`
 */
export const rbacGetRolePermissions = <O extends RBACPluginOptions>(options: O) => {
  const paginationConfig = createPaginationConfig(options)

  return createAuthEndpoint(
    "/rbac/get-role-permissions",
    {
      method: "GET",
      use: [rbacMiddleware],
      query: z
        .object({
          roleId: z.string().optional().meta({
            description: "The ID of the role.",
          }),
          roleKey: z.string().optional().meta({
            description: "The key of the role.",
          }),
          search: z.string().optional().meta({
            description:
              "The value to search in permissions. Matches permission name or key, case-insensitive.",
          }),
          isActive: zBooleanFilter,
          limit: z
            .string()
            .meta({ description: "The number of permissions to return." })
            .or(z.number())
            .optional()
            .default(paginationConfig.defaultLimit),
          offset: z
            .string()
            .meta({
              description: "The offset to start from.",
            })
            .or(z.number())
            .optional()
            .default(paginationConfig.defaultOffset),
          sortBy: sortByPermission,
          sortDirection,
        })
        .refine((data) => data.roleId || data.roleKey, {
          message: "Either roleId or roleKey is required.",
        })
        .refine((data) => !(data.roleId && data.roleKey), {
          message: "Provide either roleId or roleKey, not both.",
        }),
      metadata: {
        openapi: {
          operationId: "rbac.getRolePermissions",
          summary: "Get all permissions for a role",
          description:
            "Get all permissions for a role with pagination, search and sorting support",
          parameters: [
            {
              name: "roleId",
              in: "query",
              description: "The ID of the role. Required unless roleKey is provided.",
              schema: {
                type: "string",
                example: "role_8xKdMqQ2",
              },
            },
            {
              name: "roleKey",
              in: "query",
              description: "The key of the role. Required unless roleId is provided.",
              schema: {
                type: "string",
                example: "admin",
              },
            },
            {
              name: "search",
              in: "query",
              description:
                "The value to search in permissions. Matches permission name or key, case-insensitive.",
              schema: {
                type: "string",
                example: "user:read",
              },
            },
            {
              name: "isActive",
              in: "query",
              description:
                "Filter the returned permissions by their active status. Accepts a boolean (true/1/yes/on, false/0/no/off) or a comma-separated/repeated list.",
              schema: {
                type: "string",
              },
              examples: {
                active: { value: "true" },
                inactive: { value: "false" },
              },
            },
            {
              name: "limit",
              in: "query",
              description: "The number of permissions to return.",
              schema: {
                type: "integer",
                example: "10",
              },
            },
            {
              name: "offset",
              in: "query",
              description: "The offset to start from.",
              schema: {
                type: "integer",
                example: "0",
              },
            },
            {
              name: "sortBy",
              in: "query",
              description:
                "The permission field to sort by. Allowed: id, name, key, isActive, isSystem, createdAt, updatedAt, createdBy, updatedBy.",
              schema: {
                type: "string",
                enum: [
                  "id",
                  "name",
                  "key",
                  "isActive",
                  "isSystem",
                  "createdAt",
                  "updatedAt",
                  "createdBy",
                  "updatedBy",
                ],
              },
              examples: {
                id: { value: "id" },
                name: { value: "name" },
                key: { value: "key" },
                isActive: { value: "isActive" },
                isSystem: { value: "isSystem" },
                createdAt: { value: "createdAt" },
                updatedAt: { value: "updatedAt" },
                createdBy: { value: "createdBy" },
                updatedBy: { value: "updatedBy" },
              },
            },
            {
              name: "sortDirection",
              in: "query",
              description: "The direction to sort by.",
              schema: {
                type: "string",
                enum: ["asc", "desc"],
              },
              examples: {
                asc: { value: "asc" },
                desc: { value: "desc" },
              },
            },
          ] satisfies OpenApiParameter[],
          responses: {
            200: {
              description: "Role permissions",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      data: {
                        description: "The list payload.",
                        type: "object",
                        properties: {
                          role: {
                            $ref: "#/components/schemas/Role",
                          },
                          permissions: {
                            description: "The permissions assigned to the role.",
                            type: "array",
                            items: {
                              $ref: "#/components/schemas/Permission",
                            },
                          },
                        },
                      },
                      total: {
                        type: "number",
                        description: "Total number of matching records.",
                        example: 42,
                      },
                      limit: {
                        type: "number",
                        description: "Maximum number of records returned.",
                        example: 10,
                      },
                      offset: {
                        type: "number",
                        description: "Offset used for pagination.",
                        example: 0,
                      },
                    },
                  },
                },
              },
            },
            400: {
              description: "Invalid query parameters.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["code", "message"],
                    properties: {
                      code: {
                        type: "string",
                        enum: ["VALIDATION_ERROR"],
                        description: "The error code.",
                        example: "VALIDATION_ERROR",
                      },
                      message: {
                        type: "string",
                        description:
                          "Human-readable validation error message. `Either roleId or roleKey is required.` when neither identifier is provided, `Provide either roleId or roleKey, not both.` when both are provided.",
                        example:
                          "[query.sortDirection] Invalid input: expected 'asc' | 'desc', received 'sideways'",
                      },
                    },
                  },
                  examples: {
                    validationError: {
                      summary: "Invalid query parameters",
                      value: {
                        code: "VALIDATION_ERROR",
                        message:
                          "[query.sortDirection] Invalid input: expected 'asc' | 'desc', received 'sideways'",
                      },
                      missingRoleIdentifier: {
                        summary: "Missing identifier",
                        description: "Neither roleId nor roleKey was provided.",
                        value: {
                          code: "VALIDATION_ERROR",
                          message: "Either roleId or roleKey is required.",
                        },
                      },
                      bothRoleIdentifiers: {
                        summary: "Conflicting identifiers",
                        description: "Both roleId and roleKey were provided.",
                        value: {
                          code: "VALIDATION_ERROR",
                          message: "Provide either roleId or roleKey, not both.",
                        },
                      },
                    },
                  },
                },
              },
            },
            404: {
              description: "Role not found",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["code", "message"],
                    properties: {
                      code: {
                        type: "string",
                        enum: ["ROLE_NOT_FOUND"],
                        description: "The error code.",
                        example: "ROLE_NOT_FOUND",
                      },
                      message: {
                        type: "string",
                        enum: [RBAC_ERROR_CODES.ROLE_NOT_FOUND.message],
                        description: "Human-readable error message.",
                        example: "Role not found.",
                      },
                    },
                  },
                  examples: {
                    roleNotFound: {
                      summary: "Role not found.",
                      value: {
                        code: "ROLE_NOT_FOUND",
                        message: "Role not found.",
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    async (ctx) => {
      if (options.disabledEndpoints?.includes("getRolePermissions")) {
        throw new APIError("NOT_FOUND")
      }

      const session = ctx.context.session

      ensureUserIsAdmin(session)

      const { roleId, roleKey } = ctx.query

      let role: Role | null = null

      // Look up the role by ID or key
      if (roleId) {
        role = await ctx.context.adapter.findOne<Role>({
          model: "role",
          where: [{ field: "id", value: roleId }],
        })
      } else if (roleKey) {
        role = await ctx.context.adapter.findOne<Role>({
          model: "role",
          where: [{ field: "key", value: roleKey }],
        })
      }

      // If the role does not exist, return a 404 error
      if (!role) {
        throw APIError.from("NOT_FOUND", RBAC_ERROR_CODES.ROLE_NOT_FOUND)
      }

      // Get all role-permission mappings for this role
      const rolePermissions = await ctx.context.adapter.findMany<RolePermission>({
        model: "rolePermission",
        where: [{ field: "roleId", value: role.id }],
      })

      // Extract permission IDs
      const permissionIds = rolePermissions.map((rp) => rp.permissionId)

      const { limit, offset } = getPaginationParams(
        ctx.query?.limit,
        ctx.query?.offset,
        paginationConfig,
      )

      // If there are no permissions, return empty result
      if (permissionIds.length === 0) {
        return ctx.json({
          data: { role, permissions: [] },
          total: 0,
          limit,
          offset,
        })
      }

      // Build where clause for permissions
      const where: Where[] = [
        {
          field: "id",
          operator: "in",
          value: permissionIds,
        },
      ]

      // Add search filter over name OR key if provided
      const search = ctx.query?.search?.trim()
      if (search) {
        where.push(
          {
            field: "name",
            operator: "contains",
            value: search,
            connector: "OR",
          },
          {
            field: "key",
            operator: "contains",
            value: search,
            connector: "OR",
          },
        )
      }

      // Add isActive filter if provided
      where.push(
        ...buildFilterWhere(ctx.query as Record<string, unknown>, {
          isActive: { field: "isActive", kind: "bool" },
        }),
      )

      try {
        // Get paginated, sorted and filtered permissions
        const permissions = await ctx.context.adapter.findMany<Permission>({
          model: "permission",
          limit,
          offset,
          sortBy: ctx.query?.sortBy
            ? {
                field: ctx.query.sortBy,
                direction: ctx.query.sortDirection || "asc",
              }
            : undefined,
          where: where.length ? where : undefined,
        })

        // Get total count of filtered permissions
        const total = await ctx.context.adapter.count({
          model: "permission",
          where: where.length ? where : undefined,
        })

        return ctx.json({
          data: { role, permissions },
          total,
          limit,
          offset,
        })
      } catch {
        return ctx.json({
          data: { role, permissions: [] },
          total: 0,
          limit,
          offset,
        })
      }
    },
  )
}

/**
 * ### Endpoint
 *
 * GET `/rbac/get-role-users`
 *
 * ### API Methods
 *
 * **server:**
 * `auth.api.rbacGetRoleUsers`
 *
 * **client:**
 * `authClient.rbac.getRoleUsers`
 */
export const rbacGetRoleUsers = <O extends RBACPluginOptions>(options: O) => {
  const paginationConfig = createPaginationConfig(options)

  return createAuthEndpoint(
    "/rbac/get-role-users",
    {
      method: "GET",
      use: [rbacMiddleware],
      query: z
        .object({
          roleId: z.string().optional().meta({
            description: "The ID of the role.",
          }),
          roleKey: z.string().optional().meta({
            description: "The key of the role.",
          }),
          search: z.string().optional().meta({
            description:
              "The value to search in users. Matches user name or email, case-insensitive.",
          }),
          limit: z
            .string()
            .meta({ description: "The number of users to return." })
            .or(z.number())
            .optional()
            .default(paginationConfig.defaultLimit),
          offset: z
            .string()
            .meta({
              description: "The offset to start from.",
            })
            .or(z.number())
            .optional()
            .default(paginationConfig.defaultOffset),
          sortBy: sortByUser,
          sortDirection,
        })
        .refine((data) => data.roleId || data.roleKey, {
          message: "Either roleId or roleKey is required.",
        })
        .refine((data) => !(data.roleId && data.roleKey), {
          message: "Provide either roleId or roleKey, not both.",
        }),
      metadata: {
        openapi: {
          operationId: "rbac.getRoleUsers",
          summary: "Get all users for a role",
          description:
            "Get all users for a role with pagination, search and sorting support",
          parameters: [
            {
              name: "roleId",
              in: "query",
              description: "The ID of the role. Required unless roleKey is provided.",
              schema: {
                type: "string",
                example: "role_8xKdMqQ2",
              },
            },
            {
              name: "roleKey",
              in: "query",
              description: "The key of the role. Required unless roleId is provided.",
              schema: {
                type: "string",
                example: "admin",
              },
            },
            {
              name: "search",
              in: "query",
              description:
                "The value to search in users. Matches user name or email, case-insensitive.",
              schema: {
                type: "string",
                example: "jane",
              },
            },
            {
              name: "limit",
              in: "query",
              description: "The number of users to return.",
              schema: {
                type: "integer",
                example: "10",
              },
            },
            {
              name: "offset",
              in: "query",
              description: "The offset to start from.",
              schema: {
                type: "integer",
                example: "0",
              },
            },
            {
              name: "sortBy",
              in: "query",
              description:
                "The user field to sort by. Allowed: id, name, email, banned, createdAt, updatedAt.",
              schema: {
                type: "string",
                enum: ["id", "name", "email", "banned", "createdAt", "updatedAt"],
              },
              examples: {
                id: { value: "id" },
                name: { value: "name" },
                email: { value: "email" },
                banned: { value: "banned" },
                createdAt: { value: "createdAt" },
                updatedAt: { value: "updatedAt" },
              },
            },
            {
              name: "sortDirection",
              in: "query",
              description: "The direction to sort by.",
              schema: {
                type: "string",
                enum: ["asc", "desc"],
              },
              examples: {
                asc: { value: "asc" },
                desc: { value: "desc" },
              },
            },
          ] satisfies OpenApiParameter[],
          responses: {
            200: {
              description: "Role users",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      data: {
                        description: "The list payload.",
                        type: "object",
                        properties: {
                          role: {
                            $ref: "#/components/schemas/Role",
                          },
                          users: {
                            description: "The users the role is assigned to.",
                            type: "array",
                            items: {
                              $ref: "#/components/schemas/User",
                            },
                          },
                        },
                      },
                      total: {
                        type: "number",
                        description: "Total number of matching records.",
                        example: 42,
                      },
                      limit: {
                        type: "number",
                        description: "Maximum number of records returned.",
                        example: 10,
                      },
                      offset: {
                        type: "number",
                        description: "Offset used for pagination.",
                        example: 0,
                      },
                    },
                  },
                },
              },
            },
            400: {
              description: "Invalid query parameters.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["code", "message"],
                    properties: {
                      code: {
                        type: "string",
                        enum: ["VALIDATION_ERROR"],
                        description: "The error code.",
                        example: "VALIDATION_ERROR",
                      },
                      message: {
                        type: "string",
                        description:
                          "Human-readable validation error message. `Either roleId or roleKey is required.` when neither identifier is provided, `Provide either roleId or roleKey, not both.` when both are provided.",
                        example:
                          "[query.sortDirection] Invalid input: expected 'asc' | 'desc', received 'sideways'",
                      },
                    },
                  },
                  examples: {
                    validationError: {
                      summary: "Invalid query parameters",
                      value: {
                        code: "VALIDATION_ERROR",
                        message:
                          "[query.sortDirection] Invalid input: expected 'asc' | 'desc', received 'sideways'",
                      },
                      missingRoleIdentifier: {
                        summary: "Missing identifier",
                        description: "Neither roleId nor roleKey was provided.",
                        value: {
                          code: "VALIDATION_ERROR",
                          message: "Either roleId or roleKey is required.",
                        },
                      },
                      bothRoleIdentifiers: {
                        summary: "Conflicting identifiers",
                        description: "Both roleId and roleKey were provided.",
                        value: {
                          code: "VALIDATION_ERROR",
                          message: "Provide either roleId or roleKey, not both.",
                        },
                      },
                    },
                  },
                },
              },
            },
            404: {
              description: "Role not found",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["code", "message"],
                    properties: {
                      code: {
                        type: "string",
                        enum: ["ROLE_NOT_FOUND"],
                        description: "The error code.",
                        example: "ROLE_NOT_FOUND",
                      },
                      message: {
                        type: "string",
                        enum: [RBAC_ERROR_CODES.ROLE_NOT_FOUND.message],
                        description: "Human-readable error message.",
                        example: "Role not found.",
                      },
                    },
                  },
                  examples: {
                    roleNotFound: {
                      summary: "Role not found.",
                      value: {
                        code: "ROLE_NOT_FOUND",
                        message: "Role not found.",
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    async (ctx) => {
      if (options.disabledEndpoints?.includes("getRoleUsers")) {
        throw new APIError("NOT_FOUND")
      }

      const session = ctx.context.session

      ensureUserIsAdmin(session)

      const { roleId, roleKey } = ctx.query

      let role: Role | null = null

      // Look up the role by ID or key
      if (roleId) {
        role = await ctx.context.adapter.findOne<Role>({
          model: "role",
          where: [{ field: "id", value: roleId }],
        })
      } else if (roleKey) {
        role = await ctx.context.adapter.findOne<Role>({
          model: "role",
          where: [{ field: "key", value: roleKey }],
        })
      }

      // If the role does not exist, return a 404 error
      if (!role) {
        throw APIError.from("NOT_FOUND", RBAC_ERROR_CODES.ROLE_NOT_FOUND)
      }

      // Get all user-role mappings for this role
      const userRoles = await ctx.context.adapter.findMany<UserRole>({
        model: "userRole",
        where: [{ field: "roleId", value: role.id }],
      })

      // Extract user IDs
      const userIds = userRoles.map((ur) => ur.userId)

      const { limit, offset } = getPaginationParams(
        ctx.query?.limit,
        ctx.query?.offset,
        paginationConfig,
      )

      // If there are no users, return empty result
      if (userIds.length === 0) {
        return ctx.json({
          data: { role, users: [] },
          total: 0,
          limit,
          offset,
        })
      }

      // Build where clause for users
      const where: Where[] = [
        {
          field: "id",
          operator: "in",
          value: userIds,
        },
      ]

      // Add search filter over name OR email if provided
      const search = ctx.query?.search?.trim()
      if (search) {
        where.push(
          {
            field: "name",
            operator: "contains",
            value: search,
            connector: "OR",
          },
          {
            field: "email",
            operator: "contains",
            value: search,
            connector: "OR",
          },
        )
      }

      try {
        // Get paginated, sorted and filtered users
        const users = await ctx.context.adapter.findMany<User>({
          model: "user",
          limit,
          offset,
          sortBy: ctx.query?.sortBy
            ? {
                field: ctx.query.sortBy,
                direction: ctx.query.sortDirection || "asc",
              }
            : undefined,
          where: where.length ? where : undefined,
        })

        // Get total count of filtered users
        const total = await ctx.context.adapter.count({
          model: "user",
          where: where.length ? where : undefined,
        })

        return ctx.json({
          data: { role, users },
          total,
          limit,
          offset,
        })
      } catch {
        return ctx.json({
          data: { role, users: [] },
          total: 0,
          limit,
          offset,
        })
      }
    },
  )
}
