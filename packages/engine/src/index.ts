#!/usr/bin/env bun

import { type FeedItem, type FeedSource, identity } from "@anyfeed/utils";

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

type SerializedFeedItem = Omit<FeedItem, "publishedAt"> & { publishedAt: string };

interface CliConfig {
  sources: FeedSource[];
  items: Record<string, SerializedFeedItem[]>;
}

const deserializeItem = (item: SerializedFeedItem): FeedItem => ({
  ...item,
  publishedAt: new Date(item.publishedAt),
});

const createFetcher =
  (items: CliConfig["items"]) =>
  async (source: FeedSource): Promise<FeedItem[]> => {
    const matching = items[source.id] ?? [];
    return matching.map(deserializeItem);
  };

const loadConfig = async (path: string): Promise<CliConfig> => {
  const content = await Bun.file(path).text();
  return JSON.parse(content) as CliConfig;
};

const runCli = async (argv: string[]) => {
  const [configPath] = argv;

  if (!configPath) {
    console.error("Usage: anyfeed-engine <config.json>");
    process.exit(1);
  }

  const config = await loadConfig(configPath);
  const feedItems = await runEngine({
    sources: config.sources,
    fetch: createFetcher(config.items),
  });

  process.stdout.write(`${JSON.stringify(feedItems, null, 2)}\n`);
};

if (import.meta.main) {
  runCli(process.argv.slice(2)).catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
