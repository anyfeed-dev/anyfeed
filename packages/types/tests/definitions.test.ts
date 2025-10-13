import { describe, expect, test } from "bun:test";
import {
  SimpleActionsSchema,
  SimpleExtractDataFromHtmlActionSchema,
  SimpleGetHtmlActionSchema,
  SimpleGetJsonActionSchema,
  SimpleRouteConfigSchema,
  SimpleRouteDefinitionSchema,
} from "../src";

describe("@anyfeed/types simple schemas", () => {
  test("accepts valid simple route definition", () => {
    const parsed = SimpleRouteDefinitionSchema.parse({
      name: "example",
      type: "simple",
      actions: [
        {
          action: "get-html",
          params: {
            url: "https://example.com",
            render: "dynamic",
          },
        },
      ],
    });

    expect(parsed.name).toBe("example");
    expect(parsed.actions).toHaveLength(1);
  });

  test("rejects invalid action union members", () => {
    expect(() =>
      SimpleActionsSchema.parse([
        {
          action: "extract-data-from-html",
          params: {
            selector: "",
          },
        },
      ]),
    ).toThrow();
  });

  test("guards helper action schemas individually", () => {
    expect(() =>
      SimpleGetHtmlActionSchema.parse({
        action: "get-html",
        params: { url: "https://example.com" },
      }),
    ).not.toThrow();

    expect(() =>
      SimpleGetJsonActionSchema.parse({
        action: "get-json",
        params: {
          url: "https://example.com/api",
          method: "POST",
        },
      }),
    ).not.toThrow();

    expect(() =>
      SimpleExtractDataFromHtmlActionSchema.parse({
        action: "extract-data-from-html",
        params: {
          selector: ".title",
        },
      }),
    ).not.toThrow();
  });

  test("route config omits type field", () => {
    const config = SimpleRouteConfigSchema.parse({
      name: "config-only",
      actions: [
        {
          action: "get-html",
          params: {
            url: "https://example.com",
          },
        },
      ],
    });

    expect(config.name).toBe("config-only");
  });
});
