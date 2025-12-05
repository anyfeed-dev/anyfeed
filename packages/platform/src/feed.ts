import type { RequireAtLeastOne } from "type-fest";

/**
 * Type definitions for feed format
 */

/**
 * Author information
 * At least one of name, url, or avatar must be provided
 */
export type Author = RequireAtLeastOne<{
  /** Author's name */
  name?: string;
  /** URL of a site owned by the author. It could be a blog, micro-blog, Twitter account, and so on */
  url?: string;
  /** URL for an image for the author. Should be square and relatively large (such as 512 x 512 pixels) */
  avatar?: string;
}> & {
  /** Allow any keys starting with underscore for custom extensions */
  [key: `_${string}`]: unknown;
};

/**
 * Attachment
 */
export type Attachment = {
  /** URL of the attachment */
  url: string;
  /** MIME type, e.g., 'audio/mpeg' */
  mimeType: string;
  /** Name for the attachment. If multiple attachments have the same title, they are considered alternate representations */
  title?: string;
  /** Size of the file in bytes */
  sizeInBytes?: number;
  /** Duration in seconds when played at normal speed */
  durationInSeconds?: number;
} & {
  /** Allow any keys starting with underscore for custom extensions */
  [key: `_${string}`]: unknown;
};

/**
 * Feed item
 */
export type FeedItem = {
  /** Unique identifier for the item, unique for that feed over time */
  id: string;
  /** URL of the resource described by the item. It's the permalink */
  url?: string;
  /** URL of a page elsewhere. Especially useful for linkblogs */
  externalUrl?: string;
  /** Title (plain text). Microblog items in particular may omit titles */
  title?: string;
  /** HTML content */
  contentHtml?: string;
  /** Plain text content */
  contentText?: string;
  /** Summary, a plain text sentence or two describing the item */
  summary?: string;
  /** URL of the main image for the item */
  image?: string;
  /** URL of an image to use as a banner */
  bannerImage?: string;
  /** Publication date */
  datePublished?: Date;
  /** Modification date */
  dateModified?: Date;
  /** Author information. If not specified in an item, then the top-level authors are used */
  authors?: Author[];
  /** Tags array, can have any plain text values */
  tags?: string[];
  /** Language for this item in RFC 5646 format, e.g., 'en' or 'en-US' */
  language?: string;
  /** Related resources, e.g., podcast attachments that are audio or video files */
  attachments?: Attachment[];
} & ({ contentHtml: string } | { contentText: string }) & {
    /** Allow any keys starting with underscore for custom extensions */
    [key: `_${string}`]: unknown;
  };

/**
 * Feed object
 */
export type Feed = {
  /** Name of the feed, which will often correspond to the name of the website (blog, for instance) */
  title: string;
  /** (strongly recommended) URL of the resource that the feed describes. Should be an HTML page */
  homePageUrl?: string;
  /** Provides more detail, beyond the title, on what the feed is about */
  description?: string;
  /** Description of the purpose of the feed. For people looking at the raw JSON, should be ignored by feed readers */
  userComment?: string;
  /** URL of a feed that provides the next n items, where n is determined by the publisher */
  nextUrl?: string;
  /** URL of an image for the feed suitable to be used in a timeline. Should be square and relatively large (such as 512 x 512 pixels) */
  icon?: string;
  /** URL of an image for the feed suitable to be used in a source list. Should be square and relatively small (at least 64 x 64 pixels) */
  favicon?: string;
  /** List of feed authors */
  authors?: Author[];
  /** Primary language for the feed in RFC 5646 format, e.g., 'en' or 'en-US' */
  language?: string;
  /** Whether or not the feed is finished — that is, whether or not it will ever update again */
  expired?: boolean;
} & {
  /** Allow any keys starting with underscore for custom extensions */
  [key: `_${string}`]: unknown;
};
