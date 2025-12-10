import type { Engine, Format } from "@anyfeed/engine";
import type { Context, Hono } from "hono";
import { handleDynamicRequest } from "./dynamic-handler";
import { executeAndRespond } from "./execute-handler";
import type { RegisteredRouteInfo } from "./index";

type InternalRoutesContext = {
  app: Hono;
  engine: Engine;
  getRegisteredRoutes: () => RegisteredRouteInfo[];
};

/**
 * Register internal management routes (/_/*)
 */
export function registerInternalRoutes(ctx: InternalRoutesContext): void {
  const { app, engine, getRegisteredRoutes } = ctx;

  // GET /_/modules - List all registered modules
  app.get("/_/modules", (c: Context) => {
    return c.json({
      modules: getRegisteredRoutes().map((r) => ({
        id: r.id,
        paths: r.paths,
        route: {
          name: r.route.name,
          description: r.route.description,
          url: r.route.url,
          suggestRoutePath: r.route.suggestRoutePath,
          params: r.route.params,
          secrets: r.route.secrets,
        },
      })),
    });
  });

  // GET /_/request - Execute a route by id
  app.get("/_/request", async (c: Context) => {
    const id = c.req.query("id");
    const paramsStr = c.req.query("params");
    const format = (c.req.query("format") as Format) || "atom";
    const limitStr = c.req.query("limit");

    if (!id) {
      return c.json({ error: "Missing required parameter: id" }, 400);
    }

    // Find registered route by id
    const registeredRoute = getRegisteredRoutes().find((r) => r.id === id);
    if (!registeredRoute) {
      return c.json({ error: `Route with id "${id}" not found` }, 404);
    }

    // Parse params from JSON string
    let params: Record<string, unknown> = {};
    if (paramsStr) {
      try {
        params = JSON.parse(paramsStr);
      } catch {
        return c.json({ error: "Invalid JSON in params parameter" }, 400);
      }
    }

    // Parse limit parameter
    const limit = limitStr ? Number.parseInt(limitStr, 10) : undefined;
    const validLimit = limit && Number.isInteger(limit) && limit > 0 ? limit : undefined;

    const feedUrl = new URL(c.req.url).href;

    return executeAndRespond(c, engine, {
      route: registeredRoute.route,
      params,
      secrets: registeredRoute.secrets,
      format,
      feedUrl,
      routeId: id,
      limit: validLimit,
    });
  });

  // GET /_/dynamic - Dynamic request with query parameter
  app.get("/_/dynamic", async (c: Context) => {
    return handleDynamicRequest(c, { engine, getRegisteredRoutes });
  });

  // POST /_/dynamic - Dynamic request with JSON body
  app.post("/_/dynamic", async (c: Context) => {
    return handleDynamicRequest(c, { engine, getRegisteredRoutes });
  });
}
