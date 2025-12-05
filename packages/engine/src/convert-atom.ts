import type { Result } from "@anyfeed/platform";
import * as convert from "xml-js";

// Extract types from Result
type Feed = Result["feed"];
type FeedItem = Result["items"][number];
type Author = NonNullable<Feed["authors"]>[number];
type Attachment = NonNullable<FeedItem["attachments"]>[number];

/**
 * Sanitize string for XML (basic sanitization, xml-js handles most escaping)
 */
function sanitize(text: string): string {
  return text;
}

/**
 * Format author for Atom feed
 */
function formatAuthor(author: Author): convert.ElementCompact {
  const out: convert.ElementCompact = {};
  // Atom requires at least name, but our type system guarantees at least one field
  if (author.name) {
    out.name = author.name;
  } else {
    // Fallback: use url or avatar as name if name is not provided
    out.name = author.url || author.avatar || "Unknown";
  }
  if (author.url) {
    out.uri = author.url;
  }
  // Note: avatar is not part of Atom spec, so we omit it
  return out;
}

/**
 * Format enclosure/link for attachments
 */
function formatEnclosure(attachment: Attachment, rel = "enclosure"): convert.ElementCompact {
  return {
    _attributes: {
      rel,
      href: attachment.url,
      type: attachment.mimeType,
      ...(attachment.title && { title: attachment.title }),
      ...(attachment.sizeInBytes !== undefined && { length: attachment.sizeInBytes.toString() }),
    },
  };
}

/**
 * Format category from tag
 */
function formatCategory(term: string): convert.ElementCompact {
  return {
    _attributes: {
      term,
    },
  };
}

/**
 * Convert platform Result to Atom Feed XML format
 * Reference: https://github.com/jpmonette/feed/blob/master/src/atom1.ts
 * Note: Keys starting with underscore (_) are ignored in Atom format
 */
export function convertToAtomFeed(result: Result, options: { feedUrl: string }): string {
  // Required: id (use homePageUrl or feedUrl)
  const feedId = result.feed.homePageUrl || options.feedUrl;

  // Required: updated (use latest item date or current time)
  const latestDate =
    result.items.length > 0
      ? result.items
          .map((item) => item.dateModified || item.datePublished)
          .filter((d): d is Date => d !== undefined)
          .sort((a, b) => b.getTime() - a.getTime())[0]
      : undefined;
  const feedUpdated = latestDate || new Date();

  const base: convert.ElementCompact = {
    _declaration: { _attributes: { version: "1.0", encoding: "utf-8" } },
    feed: {
      _attributes: {
        xmlns: "http://www.w3.org/2005/Atom",
        ...(result.feed.language && { "xml:lang": result.feed.language }),
      },
      id: sanitize(feedId),
      title: result.feed.title,
      updated: feedUpdated.toISOString(),
    },
  };

  // Optional: author
  if (result.feed.authors && result.feed.authors.length > 0) {
    if (result.feed.authors.length === 1) {
      base.feed.author = formatAuthor(result.feed.authors[0]!);
    } else {
      base.feed.author = result.feed.authors.map(formatAuthor);
    }
  }

  // Links
  base.feed.link = [];

  // link (rel="alternate")
  if (result.feed.homePageUrl) {
    base.feed.link.push({
      _attributes: { rel: "alternate", href: sanitize(result.feed.homePageUrl), type: "text/html" },
    });
  }

  // link (rel="self")
  base.feed.link.push({
    _attributes: { rel: "self", href: sanitize(options.feedUrl) },
  });

  /**************************************************************************
   * "feed" node: optional elements
   *************************************************************************/

  // subtitle (from description)
  if (result.feed.description) {
    base.feed.subtitle = result.feed.description;
  }

  // logo (from icon)
  if (result.feed.icon) {
    base.feed.logo = sanitize(result.feed.icon);
  }

  // icon (from favicon)
  if (result.feed.favicon) {
    base.feed.icon = sanitize(result.feed.favicon);
  }

  // category (from tags - not directly available in feed, but we can add empty array)
  base.feed.category = [];

  // Entries
  base.feed.entry = [];

  /**************************************************************************
   * "entry" nodes
   *************************************************************************/
  for (const item of result.items) {
    // Required: title (use item title or fallback)
    const title = item.title || item.summary || "Untitled";

    // Required: updated (use dateModified or datePublished or current time)
    const updated = item.dateModified || item.datePublished || new Date();

    const entry: convert.ElementCompact = {
      title: { _attributes: { type: "text" }, _text: title },
      id: sanitize(item.id),
      updated: updated.toISOString(),
    };

    // Links
    entry.link = [];
    if (item.url) {
      entry.link.push({ _attributes: { rel: "alternate", href: sanitize(item.url), type: "text/html" } });
    }
    if (item.externalUrl) {
      entry.link.push({ _attributes: { rel: "related", href: sanitize(item.externalUrl) } });
    }

    // Optional: summary
    if (item.summary) {
      entry.summary = { _attributes: { type: "text" }, _text: item.summary };
    }

    // Optional: content
    if (item.contentHtml) {
      entry.content = { _attributes: { type: "html" }, _cdata: item.contentHtml };
    } else if (item.contentText) {
      entry.content = { _attributes: { type: "text" }, _text: item.contentText };
    }

    // Optional: published
    if (item.datePublished) {
      entry.published = item.datePublished.toISOString();
    }

    // Optional: author (use item authors or fallback to feed authors)
    const authors = item.authors || result.feed.authors;
    if (authors && authors.length > 0) {
      if (authors.length === 1) {
        entry.author = formatAuthor(authors[0]!);
      } else {
        entry.author = authors.map(formatAuthor);
      }
    }

    // Optional: category (from tags)
    if (item.tags && item.tags.length > 0) {
      entry.category = item.tags.map(formatCategory);
    }

    // Optional: attachments as enclosures
    if (item.attachments && item.attachments.length > 0) {
      for (const attachment of item.attachments) {
        entry.link.push(formatEnclosure(attachment));
      }
    }

    // Optional: image as enclosure
    if (item.image) {
      entry.link.push({
        _attributes: {
          rel: "enclosure",
          href: item.image,
          type: "image",
        },
      });
    }

    base.feed.entry.push(entry);
  }

  return convert.js2xml(base, { compact: true, ignoreComment: true, spaces: 2 });
}
