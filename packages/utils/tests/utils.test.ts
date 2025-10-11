import { describe, expect, test } from "bun:test";
import { identity } from "../src";

describe("@anyfeed/utils", () => {
  test("identity returns the same reference", () => {
    const value = { id: "demo" };
    expect(identity(value)).toBe(value);
  });

  test("identity works for primitives", () => {
    expect(identity(42)).toBe(42);
  });
});
