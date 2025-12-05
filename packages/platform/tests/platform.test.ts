import { describe, expect, test } from "bun:test";
import { defineRoute } from "../src";
import { defineSimpleActions, defineSimpleRoute, extractDataFromHtml, getHtml, getJson } from "../src/simple";

describe("simple route helpers", () => {
  test("getHtml helper returns structured action", () => {
    const action = getHtml("https://example.com", { render: "dynamic" });

    expect(action).toEqual({
      action: "get-html",
      params: {
        url: "https://example.com",
        render: "dynamic",
      },
    });
  });

  test("getJson helper applies default method", () => {
    const action = getJson("https://api.example.com/data");

    expect(action).toEqual({
      action: "get-json",
      params: {
        url: "https://api.example.com/data",
        method: "GET",
      },
    });
  });

  test("extractDataFromHtml helper wraps selector and options", () => {
    const action = extractDataFromHtml(".headline", {
      attribute: "href",
    });

    expect(action).toEqual({
      action: "extract-data-from-html",
      params: {
        selector: ".headline",
        attribute: "href",
      },
    });
  });

  test("defineSimpleActions validates and returns actions array", () => {
    const actions = defineSimpleActions([
      getHtml("https://example.com"),
      getJson("https://api.example.com/data", { method: "POST" }),
    ]);

    expect(actions).toHaveLength(2);
    const [first, second] = actions;
    if (!first || !second) {
      throw new Error("Expected two actions");
    }
    expect(first.action).toBe("get-html");
    if (second.action !== "get-json") {
      throw new Error("Expected a get-json action");
    }
    expect(second.params.method).toBe("POST");
  });

  test("defineSimpleRoute produces simple route definition", () => {
    const route = defineSimpleRoute({
      name: "my-first-simple-route",
      actions: defineSimpleActions([getHtml("https://example.com")]),
    });

    expect(route).toMatchObject({
      name: "my-first-simple-route",
      type: "simple",
    });
    expect(route.actions).toHaveLength(1);
  });

  test("defineRoute returns route definition with metadata", () => {
    const route = defineRoute({
      name: "my-first-route",
      url: "https://example.com",
      params: {
        slug: {
          type: "string" as const,
          required: true,
        },
      },
      actions: (ctx) => ({
        feed: { title: "Test Feed" },
        items: [{ id: ctx.params.slug, contentText: ctx.params.slug }],
      }),
    });

    expect(route.name).toBe("my-first-route");
    expect(route.url).toBe("https://example.com");
  });
});
