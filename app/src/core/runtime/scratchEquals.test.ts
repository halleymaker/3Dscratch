import { describe, expect, it } from "vitest";
import { scratchLikeEquals } from "./scratchEquals";

describe("scratchLikeEquals", () => {
  it("matches number and numeric string", () => {
    expect(scratchLikeEquals("123", 123)).toBe(true);
    expect(scratchLikeEquals(123, "123")).toBe(true);
  });

  it("does not equate empty string with zero", () => {
    expect(scratchLikeEquals("", 0)).toBe(false);
    expect(scratchLikeEquals(0, "")).toBe(false);
  });

  it("strict string mismatch when not both numeric", () => {
    expect(scratchLikeEquals("abc", "abc")).toBe(true);
    expect(scratchLikeEquals("abc", 123)).toBe(false);
  });
});
