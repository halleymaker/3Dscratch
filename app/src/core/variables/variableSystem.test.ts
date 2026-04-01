import { describe, expect, it } from "vitest";
import { VariableSystem } from "./variableSystem";

describe("VariableSystem", () => {
  it("set/get/change variable", () => {
    const vs = new VariableSystem();
    vs.setVariable("a", 1);
    expect(vs.getVariable("a")).toBe(1);
    vs.changeVariable("a", 2);
    expect(vs.getVariable("a")).toBe(3);
  });

  it("list operations are 1-based", () => {
    const vs = new VariableSystem();
    vs.createList("L", []);
    vs.addToList("L", "x");
    vs.addToList("L", "y");
    expect(vs.getListLength("L")).toBe(2);
    expect(vs.getListItem("L", 1)).toBe("x");
    vs.insertListItem("L", 1, "z");
    expect(vs.getListItem("L", 1)).toBe("z");
    vs.setListItem("L", 2, "k");
    expect(vs.getListItem("L", 2)).toBe("k");
    vs.deleteListItem("L", 2);
    expect(vs.getListLength("L")).toBe(2);
  });

  it("listContains uses strict equality", () => {
    const vs = new VariableSystem();
    vs.createList("L", []);
    vs.addToList("L", 1);
    expect(vs.listContains("L", 1)).toBe(true);
    expect(vs.listContains("L", "1")).toBe(false);
  });

  it("edge cases: invalid indices and non-finite change", () => {
    const vs = new VariableSystem();
    vs.changeVariable("n", "not-a-number");
    expect(vs.getVariable("n")).toBe(0);

    vs.createList("L", ["a"]);
    vs.deleteListItem("L", 0);
    vs.deleteListItem("L", -1);
    expect(vs.getListLength("L")).toBe(1);

    vs.setListItem("L", 0, "x");
    expect(vs.getListItem("L", 1)).toBe("a");

    vs.insertListItem("L", 999, "b");
    expect(vs.getListLength("L")).toBe(2);
    expect(vs.getListItem("L", 2)).toBe("b");
  });
});

