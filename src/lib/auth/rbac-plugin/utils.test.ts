import { describe, expect, it } from "vitest"
import { getPaginationParams } from "./utils"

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
