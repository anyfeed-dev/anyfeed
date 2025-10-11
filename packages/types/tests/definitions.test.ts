import { describe, expect, test } from "bun:test";
import type { FeedItem, FeedSource } from "../src";

describe("@anyfeed/types", () => {
  test("feed item shape", () => {
    const source: FeedSource = {
      id: "source-1",
      title: "Example Source",
      description: "Demo source for tests",
    };

    const item: FeedItem = {
      id: "item-1",
      title: "Hello World",
      summary: "Test feed item",
      url: "https://example.com/item-1",
      publishedAt: new Date("2024-01-01T00:00:00.000Z"),
    };

    expect(item.id).toBe("item-1");
    expect(source.id).toBe("source-1");
  });
});
