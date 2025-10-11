import { describe, expect, test } from "bun:test";
import type { FeedItem, FeedSource } from "@anyfeed/types";
import { runEngine } from "../src";

describe("@anyfeed/engine", () => {
  test("runEngine requests each source and returns sorted items", async () => {
    const sources: FeedSource[] = [
      { id: "source-a", title: "Source A" },
      { id: "source-b", title: "Source B" },
    ];

    const feedItems: Record<string, FeedItem[]> = {
      "source-a": [
        {
          id: "a-1",
          title: "A1",
          url: "https://example.com/a-1",
          publishedAt: new Date("2024-01-01T08:30:00.000Z"),
        },
      ],
      "source-b": [
        {
          id: "b-1",
          title: "B1",
          url: "https://example.com/b-1",
          publishedAt: new Date("2024-01-02T08:30:00.000Z"),
        },
      ],
    };

    const fetchCalls: string[] = [];

    const fetch = async (source: FeedSource): Promise<FeedItem[]> => {
      fetchCalls.push(source.id);
      return feedItems[source.id] ?? [];
    };

    const results = await runEngine({ sources, fetch });

    expect(fetchCalls).toEqual(["source-a", "source-b"]);
    expect(results.map(({ id }) => id)).toEqual(["b-1", "a-1"]);
  });
});
