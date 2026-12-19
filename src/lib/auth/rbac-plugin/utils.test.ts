import { APIError } from "better-auth/api"
import { describe, expect, it } from "vitest"
import {
  dedupeIds,
  getPaginationParams,
  mapWithConcurrency,
  normalizeIdBatch,
} from "./utils"

const defaults = {
  defaultLimit: 10,
  maxLimit: 100,
  defaultOffset: 0,
  maxOffset: 1000,
}

describe("getPaginationParams", () => {
  it("floors fractional limit and offset", () => {
    expect(getPaginationParams(1.9, 2.7, defaults)).toEqual({
      limit: 1,
      offset: 2,
    })
  })

  it("floors fractional string inputs", () => {
    expect(getPaginationParams("5.8", "3.2", defaults)).toEqual({
      limit: 5,
      offset: 3,
    })
  })

  it("clamps defaults to configured bounds", () => {
    expect(
      getPaginationParams(undefined, undefined, {
        defaultLimit: 500,
        maxLimit: 25,
        defaultOffset: -10,
        maxOffset: 50,
      }),
    ).toEqual({
      limit: 25,
      offset: 0,
    })
  })

  it("falls back to safe defaults for invalid values", () => {
    expect(getPaginationParams("abc", "NaN", defaults)).toEqual({
      limit: 10,
      offset: 0,
    })
    expect(getPaginationParams(0, -1, defaults)).toEqual({
      limit: 10,
      offset: 0,
    })
  })

  it("clamps requested values to max bounds", () => {
    expect(getPaginationParams(999, 9999, defaults)).toEqual({
      limit: 100,
      offset: 1000,
    })
  })
})

describe("normalizeIdBatch", () => {
  it("dedupes ids while preserving order", () => {
    expect(dedupeIds(["a", "b", "a", "c", "b"])).toEqual(["a", "b", "c"])
  })

  it("dedupes before enforcing the batch cap", () => {
    expect(
      normalizeIdBatch(["a", "a", "b"], { maxBatchAssignmentSize: 2 }, "ids"),
    ).toEqual(["a", "b"])
  })

  it("throws BATCH_TOO_LARGE when deduped ids exceed the cap", () => {
    try {
      normalizeIdBatch(["a", "b", "c"], { maxBatchAssignmentSize: 2 }, "roleIds")
      throw new Error("expected to throw")
    } catch (e) {
      const err = e as APIError
      expect(err.body?.code).toBe("BATCH_TOO_LARGE")
      expect(err.body?.details).toMatchObject({
        ids: "roleIds",
        provided: 3,
        maxBatchAssignmentSize: 2,
      })
    }
  })
})

describe("mapWithConcurrency", () => {
  it("returns empty array for empty input", async () => {
    await expect(mapWithConcurrency([], 2, async () => 1)).resolves.toEqual([])
  })

  it("maps items preserving order and respecting sequential fallback", async () => {
    const seen: number[] = []
    const result = await mapWithConcurrency([1, 2, 3], 0, async (n) => {
      seen.push(n)
      return n * 2
    })
    expect(result).toEqual([2, 4, 6])
    expect(seen).toEqual([1, 2, 3])
  })

  it("rethrows the first failure", async () => {
    await expect(
      mapWithConcurrency([1, 2, 3], 2, async (n) => {
        if (n === 2) throw new Error("boom")
        return n
      }),
    ).rejects.toThrow("boom")
  })
})
