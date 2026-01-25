export * from "./html";
export * from "./markdown";
export * from "./ofetch";
export * from "./zod";

export type FeedIdentifier = string;

export interface FeedSource {
  id: FeedIdentifier;
  title: string;
  description?: string;
}

export interface FeedItem {
  id: FeedIdentifier;
  title: string;
  summary?: string;
  url: string;
  publishedAt: Date;
}

export const identity = <T>(value: T): T => value;
