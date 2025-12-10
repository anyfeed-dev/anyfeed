import type { Engine, ExecuteResult, Format } from "@anyfeed/engine";
import type { AnyRouteDefinition } from "@anyfeed/platform";
import type { Context } from "hono";

export type ExecuteOptions = {
  route: AnyRouteDefinition;
  params: Record<string, unknown>;
  secrets?: Record<string, string>;
  format: Format;
  feedUrl: string;
  routeId: string;
  /** Limit the number of items returned */
  limit?: number;
};

/**
 * Execute a route and return the appropriate response
 */
export async function executeAndRespond(c: Context, engine: Engine, options: ExecuteOptions): Promise<Response> {
  const { route, params, secrets, format, feedUrl, routeId, limit } = options;

  try {
    const result = await engine.execute(route, {
      params,
      secrets,
      format,
      feedUrl,
      routeId,
      limit,
    });

    return formatResponse(c, result);
  } catch (error) {
    console.error(`Route ${route.name} execution failed:`, error);
    return c.json(
      {
        error: "Internal server error",
        message: error instanceof Error ? error.message : String(error),
      },
      500,
    );
  }
}

/**
 * Format the execute result into an HTTP response
 */
export function formatResponse(c: Context, result: ExecuteResult): Response {
  if (result.type === "jsonfeed") {
    return c.text(JSON.stringify(result.jsonfeed), 200, {
      "Content-Type": "application/feed+json; charset=utf-8",
    });
  }
  if (result.type === "atom") {
    return c.text(result.atom, 200, {
      "Content-Type": "application/atom+xml; charset=utf-8",
    });
  }
  return c.json(result, 500);
}
