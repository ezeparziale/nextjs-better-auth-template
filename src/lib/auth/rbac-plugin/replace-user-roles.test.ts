import { describe, expect, it } from "vitest"
import { replaceUserRoles } from "./replace-user-roles"
import { createFakeAdapter } from "./test-helpers"

describe("replaceUserRoles", () => {
  it("computes add/remove/keep diff and applies it atomically", async () => {
    const fake = createFakeAdapter({
      transaction: "supported",
      rows: [
        { __model: "userRole", id: "ur1", userId: "u1", roleId: "r1" },
        { __model: "userRole", id: "ur2", userId: "u1", roleId: "r2" },
      ],
    })

    const result = await replaceUserRoles({
      adapter: fake.adapter,
      userId: "u1",
      roleIds: ["r2", "r3", "r3"],
    })

    expect(result).toEqual({ addedCount: 1, removedCount: 1, keptCount: 1 })
    expect(
      fake
        .rowsOf("userRole")
        .map((r) => r.roleId)
        .sort(),
    ).toEqual(["r2", "r3"])
    expect(fake.commits()).toBe(1)
  })

  it("returns zero counts when target matches current", async () => {
    const fake = createFakeAdapter({
      rows: [{ __model: "userRole", id: "ur1", userId: "u1", roleId: "r1" }],
    })

    const result = await replaceUserRoles({
      adapter: fake.adapter,
      userId: "u1",
      roleIds: ["r1"],
    })

    expect(result).toEqual({ addedCount: 0, removedCount: 0, keptCount: 1 })
    expect(fake.countOf("deleteMany", "userRole")).toBe(0)
    expect(fake.countOf("create", "userRole")).toBe(0)
  })
})
