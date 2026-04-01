import { describe, expect, it } from "vitest";
import { getMaterialPresetById } from "./materials";

describe("materials", () => {
  it("returns preset by id", () => {
    expect(getMaterialPresetById("mat.metal")?.title).toBeTruthy();
    expect(getMaterialPresetById("")).toBeNull();
  });
});

