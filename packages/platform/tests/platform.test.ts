import { describe, expect, test } from "bun:test";
import type { FeedItem, FeedSource } from "@anyfeed/types";
import { combineFeedResults } from "../src";

describe("@anyfeed/platform", () => {
  test("combineFeedResults merges and sorts feed items", () => {
    const sourceA: FeedSource = { id: "a", title: "Source A" };
    const sourceB: FeedSource = { id: "b", title: "Source B" };

    const itemA: FeedItem = {
      id: "a-1",
      title: "From A",
      url: "https://example.com/a-1",
      publishedAt: new Date("2024-01-01T00:00:00.000Z"),
    };
    const itemB: FeedItem = {
      id: "b-1",
      title: "From B",
      url: "https://example.com/b-1",
      publishedAt: new Date("2024-01-02T00:00:00.000Z"),
    };

    const combined = combineFeedResults([
      { source: sourceA, items: [itemA] },
      { source: sourceB, items: [itemB] },
    ]);

    expect(combined).toHaveLength(2);
    expect(combined.at(0)?.id).toBe("b-1");
    expect(combined.at(1)?.id).toBe("a-1");
  });
});
