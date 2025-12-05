import type { AnyRouteDefinition, Result } from "@anyfeed/platform";

export type Format = "atom" | "jsonfeed";

export async function execute(
  route: AnyRouteDefinition,
  options: {
    params: Record<string, unknown>;
    format: Format;
  },
): Promise<unknown> {
  const result: Result = await route.actions({
    params: options.params,
  });

  console.log(options.format);

  return result;
}
