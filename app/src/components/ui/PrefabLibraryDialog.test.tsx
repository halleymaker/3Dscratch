import { describe, expect, it } from "vitest";
import { PREFABS } from "@/core/assets/prefabs";

describe("PrefabLibraryDialog", () => {
  it("has prefabs list", () => {
    expect(PREFABS.length).toBeGreaterThan(0);
  });
});

