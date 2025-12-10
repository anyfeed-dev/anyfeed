import type { Result } from "@anyfeed/platform";
import type { JsonFeedTypes } from "@anyfeed/types";

// Extract types from Result
type Feed = Result["feed"];
type FeedItem = Result["items"][number];
type Author = NonNullable<Feed["authors"]>[number];
type Attachment = NonNullable<FeedItem["attachments"]>[number];

/**
 * Convert Date to RFC 3339 format string
 */
function dateToRFC3339(date: Date): string {
  return date.toISOString();
}

/**
 * Convert platform Author to JSON Feed Author
 * Author must have at least one of: name, url, or avatar
 */
function convertAuthor(author: Author): JsonFeedTypes.Author {
  const jsonAuthor: Partial<JsonFeedTypes.Author> = {};
  if (author.name) jsonAuthor.name = author.name;
  if (author.url) jsonAuthor.url = author.url;
  if (author.avatar) jsonAuthor.avatar = author.avatar;

  // Preserve any keys starting with underscore
  for (const key in author) {
    if (key.startsWith("_")) {
      (jsonAuthor as Record<string, unknown>)[key] = (author as Record<string, unknown>)[key];
    }
  }

  // Ensure at least one field exists (type system guarantees this, but runtime check for safety)
  if (!jsonAuthor.name && !jsonAuthor.url && !jsonAuthor.avatar) {
    throw new Error("Author must have at least one of: name, url, or avatar");
  }

  return jsonAuthor as JsonFeedTypes.Author;
}

/**
 * Convert platform Attachment to JSON Feed Attachment
 */
function convertAttachment(attachment: Attachment): JsonFeedTypes.Attachment {
  const jsonAttachment: Partial<JsonFeedTypes.Attachment> & { url: string; mime_type: string } = {
    url: attachment.url,
    mime_type: attachment.mimeType,
    ...(attachment.title && { title: attachment.title }),
    ...(attachment.sizeInBytes !== undefined && { size_in_bytes: attachment.sizeInBytes }),
    ...(attachment.durationInSeconds !== undefined && {
      duration_in_seconds: attachment.durationInSeconds,
    }),
  };

  // Preserve any keys starting with underscore
  for (const key in attachment) {
    if (key.startsWith("_")) {
      (jsonAttachment as Record<string, unknown>)[key] = (attachment as Record<string, unknown>)[key];
    }
  }

  return jsonAttachment as JsonFeedTypes.Attachment;
}

/**
 * Convert platform FeedItem to JSON Feed Item
 * Item must have at least one of: content_html or content_text
 */
function convertItem(item: FeedItem): JsonFeedTypes.Item {
  const jsonItem: Partial<JsonFeedTypes.Item> & { id: string } = {
    id: item.id,
  };

  if (item.url) jsonItem.url = item.url;
  if (item.externalUrl) jsonItem.external_url = item.externalUrl;
  if (item.title) jsonItem.title = item.title;
  if (item.contentHtml) jsonItem.content_html = item.contentHtml;
  if (item.contentText) jsonItem.content_text = item.contentText;
  if (item.summary) jsonItem.summary = item.summary;
  if (item.image) jsonItem.image = item.image;
  if (item.bannerImage) jsonItem.banner_image = item.bannerImage;
  if (item.datePublished) jsonItem.date_published = dateToRFC3339(item.datePublished);
  if (item.dateModified) jsonItem.date_modified = dateToRFC3339(item.dateModified);
  if (item.authors) jsonItem.authors = item.authors.map(convertAuthor);
  if (item.tags) jsonItem.tags = item.tags;
  if (item.language) jsonItem.language = item.language;
  if (item.attachments) jsonItem.attachments = item.attachments.map(convertAttachment);

  // Preserve any keys starting with underscore
  for (const key in item) {
    if (key.startsWith("_")) {
      (jsonItem as Record<string, unknown>)[key] = (item as Record<string, unknown>)[key];
    }
  }

  // Ensure at least one content field exists (type system guarantees this via intersection type)
  if (!jsonItem.content_html && !jsonItem.content_text) {
    throw new Error("Item must have at least one of: content_html or content_text");
  }

  return jsonItem as JsonFeedTypes.Item;
}

/**
 * Convert platform Result to JSON Feed format
 */
export function convertToJsonfeed(result: Result, options: { feedUrl: string }): JsonFeedTypes.Feed {
  const feed: JsonFeedTypes.Feed = {
    version: "https://jsonfeed.org/version/1.1",
    title: result.feed.title,
    ...(result.feed.homePageUrl && { home_page_url: result.feed.homePageUrl }),
    feed_url: options.feedUrl,
    ...(result.feed.description && { description: result.feed.description }),
    ...(result.feed.userComment && { user_comment: result.feed.userComment }),
    ...(result.feed.nextUrl && { next_url: result.feed.nextUrl }),
    ...(result.feed.icon && { icon: result.feed.icon }),
    ...(result.feed.favicon && { favicon: result.feed.favicon }),
    ...(result.feed.authors && { authors: result.feed.authors.map(convertAuthor) }),
    ...(result.feed.language && { language: result.feed.language }),
    ...(result.feed.expired !== undefined && { expired: result.feed.expired }),
    items: result.items.map(convertItem),
  };

  // Preserve any keys starting with underscore from feed
  for (const key in result.feed) {
    if (key.startsWith("_")) {
      (feed as Record<string, unknown>)[key] = (result.feed as Record<string, unknown>)[key];
    }
  }

  return feed;
}
