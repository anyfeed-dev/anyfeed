import { type FeedItem, type FeedSource, identity } from "@anyfeed/utils";

// FIXME: refactor this

export type EngineInput = {
  sources: FeedSource[];
  fetch: (source: FeedSource) => Promise<FeedItem[]>;
};

export const runEngine = async ({ sources, fetch }: EngineInput): Promise<FeedItem[]> => {
  const collected: FeedItem[] = [];

  for (const source of sources) {
    const items = identity(await fetch(source));
    collected.push(...items);
  }

  return collected;
};
