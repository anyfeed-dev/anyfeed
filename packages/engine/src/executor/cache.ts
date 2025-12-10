import type { Result } from "@anyfeed/platform";
import type { Jsonify } from "type-fest";

/**
 * Deserialize a JSON-serialized Result back to Result
 * Converts date strings back to Date objects
 */
export function deserialize(json: Jsonify<Result>): Result {
  return {
    feed: json.feed,
    items: json.items.map((item) => ({
      ...item,
      datePublished: item.datePublished ? new Date(item.datePublished) : undefined,
      dateModified: item.dateModified ? new Date(item.dateModified) : undefined,
    })),
  };
}
