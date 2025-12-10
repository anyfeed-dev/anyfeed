import type { Result } from "@anyfeed/platform";
import type { JsonFeedTypes } from "@anyfeed/types";
import type { JsonValue } from "type-fest";
import { convertToAtomFeed } from "./convert-atom";
import { convertToJsonfeed } from "./convert-jsonfeed";

export type Format = "atom" | "jsonfeed";

export type TransformOptions = {
  feedUrl: string;
};

/**
 * Transform result types:
 * - type: "jsonfeed" -> jsonfeed format
 * - type: "atom" -> atom format
 */
export type TransformResult = { type: "jsonfeed"; jsonfeed: JsonValue } | { type: "atom"; atom: string };

/**
 * Transformer class for converting Result to different feed formats
 */
export class Transformer {
  /**
   * Convert Result to specified format
   */
  format(result: Result, format: Format, options: TransformOptions): TransformResult {
    if (format === "jsonfeed") {
      return { type: "jsonfeed", jsonfeed: this.toJsonFeed(result, options) };
    }
    return { type: "atom", atom: this.toAtom(result, options) };
  }

  /**
   * Convert Result to Atom feed XML format
   */
  toAtom(result: Result, options: TransformOptions): string {
    return convertToAtomFeed(result, options);
  }

  /**
   * Convert Result to JSON Feed format
   */
  toJsonFeed(result: Result, options: TransformOptions): JsonFeedTypes.Feed {
    return convertToJsonfeed(result, options);
  }
}
