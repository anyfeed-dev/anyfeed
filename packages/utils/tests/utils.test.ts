import { describe, expect, test } from "bun:test";
import type { FeedItem } from "@anyfeed/types";
import { normalizeFeedItem, sortByPublishedDate } from "../src";

describe("@anyfeed/utils", () => {
  test("normalizeFeedItem trims fields", () => {
    const item: FeedItem = {
      id: "  item-1  ",
      title: "  Title  ",
      summary: "  Summary  ",
      url: "https://example.com",
      publishedAt: new Date("2024-01-01T00:00:00.000Z"),
    };

    const normalized = normalizeFeedItem(item);

    expect(normalized.id).toBe("item-1");
    expect(normalized.title).toBe("Title");
    expect(normalized.summary).toBe("Summary");
  });

  test("sortByPublishedDate orders from newest to oldest", () => {
    const older: FeedItem = {
      id: "older",
      title: "Older",
      url: "https://example.com/older",
      publishedAt: new Date("2023-12-31T23:00:00.000Z"),
    };
    const newer: FeedItem = {
      id: "newer",
      title: "Newer",
      url: "https://example.com/newer",
      publishedAt: new Date("2024-01-01T00:00:00.000Z"),
    };

    const sorted = sortByPublishedDate([older, newer]);

    expect(sorted[0]?.id).toBe("newer");
    expect(sorted[1]?.id).toBe("older");
  });
});
