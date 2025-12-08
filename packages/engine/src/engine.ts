import type { AnyRouteDefinition, Result } from "@anyfeed/platform";
import type { JsonValue } from "type-fest";
import { convertToAtomFeed } from "./convert-atom";
import { convertToJsonfeed } from "./convert-jsonfeed";

export type Format = "atom" | "jsonfeed";

/**
 * Execute result types:
 * - type: "jsonfeed" -> jsonfeed format
 * - type: "atom" -> atom format
 */
export type ExecuteResult =
  | { type: "jsonfeed"; jsonfeed: JsonValue } // jsonfeed format
  | { type: "atom"; atom: string }; // atom format

export class Engine {
  async execute(
    route: AnyRouteDefinition,
    options: {
      params: Record<string, unknown>;
      secrets?: Record<string, string>;
      format: Format;
      feedUrl: string;
    },
  ): Promise<ExecuteResult> {
    return this._execute(route, options);
  }

  private async _execute(
    route: AnyRouteDefinition,
    options: {
      params: Record<string, unknown>;
      secrets?: Record<string, string>;
      format: Format;
      feedUrl: string;
    },
  ): Promise<ExecuteResult> {
    const result: Result = await route.actions({
      params: options.params,
      secrets: options.secrets ?? {},
    });

    const extra = { feedUrl: options.feedUrl };

    if (options.format === "jsonfeed") {
      return { type: "jsonfeed", jsonfeed: convertToJsonfeed(result, extra) };
    } else {
      return { type: "atom", atom: convertToAtomFeed(result, extra) };
    }
  }
}
