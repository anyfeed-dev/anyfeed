import type { AnyRouteDefinition } from "@anyfeed/platform";

export async function execute(
  route: AnyRouteDefinition,
  options: {
    params: Record<string, unknown>;
  },
): Promise<unknown> {
  const result = await route.actions({
    params: options.params,
  });

  return result;
}
