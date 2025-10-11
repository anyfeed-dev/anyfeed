import type { FeedItem, FeedSource } from "@anyfeed/types";
import { normalizeFeedItem, sortByPublishedDate } from "@anyfeed/utils";

export interface FetchResult {
  source: FeedSource;
  items: FeedItem[];
}

export const combineFeedResults = (results: FetchResult[]): FeedItem[] => {
  const combined = results.flatMap(({ items }) => items.map(normalizeFeedItem));
  return sortByPublishedDate(combined);
};
