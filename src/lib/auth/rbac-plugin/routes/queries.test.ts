import { beforeAll, describe, expect, it, vi } from "vitest"
import {
  assignRoleToUser,
  grantPermission,
  RBAC_ADMIN_EMAIL,
  RBAC_MEMBER_EMAIL,
  RBAC_PASSWORD,
  rbacApi,
  runAsAdmin,
  seedPermission,
  seedRole,
  setupRbacTest,
  signUpMember,
  type RbacQueriesApi,
  type RbacTestContext,
} from "../test-helpers"

describe("rbac-plugin routes/queries", () => {
  let ctx: RbacTestContext
  let api: RbacQueriesApi
  let memberId: string

  const setUserBanned = async (email: string, banned: boolean) => {
    await ctx.db.update({
      model: "user",
      where: [{ field: "email", value: email }],
      update: { banned },
    })
  }

  beforeAll(async () => {
    ctx = await setupRbacTest()
    api = rbacApi(ctx)
    memberId = await signUpMember(ctx)
  })

  describe("rbac.checkPermission", () => {
    it("returns true when the target user has the permission through an active role", async () => {
      await grantPermission(ctx, memberId, "post:create")

      const result = await runAsAdmin(ctx, (headers) =>
        api.rbacCheckPermission({
          body: { userId: memberId, permissionKey: "post:create" },
          headers,
        }),
      )

      expect(result).toEqual({ hasPermission: true })
    })

    it("returns false when none of the user's roles grant the permission", async () => {
      await seedPermission(ctx, "post:read")
      const role = await seedRole(ctx, "reader")
      await assignRoleToUser(ctx, memberId, role.id)

      const result = await runAsAdmin(ctx, (headers) =>
        api.rbacCheckPermission({
          body: { userId: memberId, permissionKey: "post:read" },
          headers,
        }),
      )

      expect(result).toEqual({ hasPermission: false })
    })

    it("returns 404 USER_NOT_FOUND for an unknown user", async () => {
      await runAsAdmin(ctx, async (headers) => {
        await expect(
          api.rbacCheckPermission({
            body: { userId: "user_missing", permissionKey: "post:create" },
            headers,
          }),
        ).rejects.toMatchObject({
          statusCode: 404,
          body: { code: "USER_NOT_FOUND" },
        })
      })
    })

    it("returns false for a banned target user even when the permission is granted", async () => {
      await grantPermission(ctx, memberId, "post:delete")
      await setUserBanned(RBAC_MEMBER_EMAIL, true)

      try {
        const result = await runAsAdmin(ctx, (headers) =>
          api.rbacCheckPermission({
            body: { userId: memberId, permissionKey: "post:delete" },
            headers,
          }),
        )

        expect(result).toEqual({ hasPermission: false })
      } finally {
        await setUserBanned(RBAC_MEMBER_EMAIL, false)
      }
    })

    it("rejects non-admin sessions with 403", async () => {
      await ctx.runWithUser(RBAC_MEMBER_EMAIL, RBAC_PASSWORD, async (headers) => {
        await expect(
          api.rbacCheckPermission({
            body: { userId: memberId, permissionKey: "post:create" },
            headers,
          }),
        ).rejects.toMatchObject({ statusCode: 403 })
      })
    })

    it("rejects unauthenticated requests with 401", async () => {
      await expect(
        api.rbacCheckPermission({
          body: { userId: memberId, permissionKey: "post:create" },
          headers: new Headers(),
        }),
      ).rejects.toMatchObject({ statusCode: 401 })
    })

    it("rejects a body without permissionKey with 400", async () => {
      await runAsAdmin(ctx, async (headers) => {
        await expect(
          api.rbacCheckPermission({
            body: { userId: memberId } as unknown as {
              userId: string
              permissionKey: string
            },
            headers,
          }),
        ).rejects.toMatchObject({ statusCode: 400 })
      })
    })
  })

  describe("rbac.hasPermission", () => {
    it("returns true for the current session user when the permission is granted", async () => {
      await grantPermission(ctx, memberId, "comment:create")

      await ctx.runWithUser(RBAC_MEMBER_EMAIL, RBAC_PASSWORD, async (headers) => {
        const result = await api.rbacHasPermission({
          body: { permissionKey: "comment:create" },
          headers,
        })

        expect(result).toEqual({ hasPermission: true })
      })
    })

    it("returns false when no role of the current user grants the permission", async () => {
      await seedPermission(ctx, "comment:read")

      await ctx.runWithUser(RBAC_MEMBER_EMAIL, RBAC_PASSWORD, async (headers) => {
        const result = await api.rbacHasPermission({
          body: { permissionKey: "comment:read" },
          headers,
        })

        expect(result).toEqual({ hasPermission: false })
      })
    })

    it("returns false for a banned current user even when the permission is granted", async () => {
      await grantPermission(ctx, memberId, "comment:update")

      const { headers } = await ctx.signInWithUser(RBAC_MEMBER_EMAIL, RBAC_PASSWORD)
      await setUserBanned(RBAC_MEMBER_EMAIL, true)

      try {
        const result = await api.rbacHasPermission({
          body: { permissionKey: "comment:update" },
          headers,
        })

        expect(result).toEqual({ hasPermission: false })
      } finally {
        await setUserBanned(RBAC_MEMBER_EMAIL, false)
      }
    })

    it("rejects unauthenticated requests with 401", async () => {
      await expect(
        api.rbacHasPermission({
          body: { permissionKey: "comment:create" },
          headers: new Headers(),
        }),
      ).rejects.toMatchObject({ statusCode: 401 })
    })

    it("rejects a body without permissionKey with 400", async () => {
      await ctx.runWithUser(RBAC_MEMBER_EMAIL, RBAC_PASSWORD, async (headers) => {
        await expect(
          api.rbacHasPermission({
            body: {} as unknown as { permissionKey: string },
            headers,
          }),
        ).rejects.toMatchObject({ statusCode: 400 })
      })
    })

    it("returns 404 USER_NOT_FOUND when the session user row is gone", async () => {
      const { headers } = await ctx.signInWithUser(RBAC_ADMIN_EMAIL, RBAC_PASSWORD)
      const context = await ctx.auth.$context
      const original = context.adapter.findOne.bind(context.adapter)

      // The session resolution fetches the user with a join inside the
      // `session` lookup, so the handler's `user` findOne is the first
      // user-model read of the request: reporting it as a miss simulates the
      // row being gone while the session itself stays valid.
      const findOne = vi
        .spyOn(context.adapter, "findOne")
        .mockImplementation(async (args) => {
          if (args.model === "user") return null
          return original(args)
        })

      try {
        await expect(
          api.rbacHasPermission({
            body: { permissionKey: "comment:create" },
            headers,
          }),
        ).rejects.toMatchObject({
          statusCode: 404,
          body: { code: "USER_NOT_FOUND" },
        })
      } finally {
        findOne.mockRestore()
      }
    })
  })

  describe("disabled endpoints", () => {
    let disabledCtx: RbacTestContext
    let disabledApi: RbacQueriesApi

    beforeAll(async () => {
      disabledCtx = await setupRbacTest(
        {},
        { disabledEndpoints: ["checkPermission", "hasPermission"] },
      )
      disabledApi = rbacApi(disabledCtx)
    })

    it("rbac.checkPermission returns 404 when the endpoint is disabled", async () => {
      await runAsAdmin(disabledCtx, async (headers) => {
        await expect(
          disabledApi.rbacCheckPermission({
            body: { userId: "any", permissionKey: "post:create" },
            headers,
          }),
        ).rejects.toMatchObject({ statusCode: 404 })
      })
    })

    it("rbac.hasPermission returns 404 when the endpoint is disabled", async () => {
      await runAsAdmin(disabledCtx, async (headers) => {
        await expect(
          disabledApi.rbacHasPermission({
            body: { permissionKey: "post:create" },
            headers,
          }),
        ).rejects.toMatchObject({ statusCode: 404 })
      })
    })
  })
})
