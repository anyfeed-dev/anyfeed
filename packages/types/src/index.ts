export type FeedIdentifier = string;

export interface FeedItem {
  id: FeedIdentifier;
  title: string;
  summary?: string;
  url: string;
  publishedAt: Date;
}

export interface FeedSource {
  id: FeedIdentifier;
  title: string;
  description?: string;
}
