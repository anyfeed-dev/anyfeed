import type { AnyRouteDefinition, Result } from "@anyfeed/platform";
import type { JsonValue } from "type-fest";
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

export async function execute(
  route: AnyRouteDefinition,
  options: {
    params: Record<string, unknown>;
    format: Format;
  },
): Promise<ExecuteResult> {
  const result: Result = await route.actions({
    params: options.params,
  });

  console.log(options.format);

  // 根据 format 返回对应的类型：
  // jsonfeed -> type: "jsonfeed"
  // atom -> type: "atom"
  if (options.format === "jsonfeed") {
    return { type: "jsonfeed", jsonfeed: convertToJsonfeed(result) };
  }
  // TODO atom format 需要序列化为 XML
  return { type: "atom", atom: "<TODO />" };
}
