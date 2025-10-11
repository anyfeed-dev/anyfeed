import type { FeedItem } from "@anyfeed/types";

export const normalizeFeedItem = (item: FeedItem): FeedItem => ({
  ...item,
  id: item.id.trim(),
  title: item.title.trim(),
  summary: item.summary?.trim(),
});

export const sortByPublishedDate = (items: FeedItem[]): FeedItem[] =>
  [...items].sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
