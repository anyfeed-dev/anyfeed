import type { AnyRouteDefinition, Result } from "@anyfeed/platform";

export async function execute(
  route: AnyRouteDefinition,
  options: {
    params: Record<string, unknown>;
  },
): Promise<unknown> {
  const result: Result = await route.actions({
    params: options.params,
  });

  return result;
}
