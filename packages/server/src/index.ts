import { Engine, type EngineOptions, type Format } from "@anyfeed/engine";
import type { AnyRouteDefinition, RouteParamDefinition } from "@anyfeed/platform";
import { Hono } from "hono";

export type RegisterOptions = {
  /** Unique identifier for this route registration */
  id: string;
  /** Custom path(s) for the route (overrides suggestRoutePath) */
  path?: string | string[];
  /** Secrets to pass to the route */
  secrets?: Record<string, string>;
};

export type RegisteredRouteInfo = {
  id: string;
  paths: string[];
  route: AnyRouteDefinition;
  secrets?: Record<string, string>;
};

export type ServerOptions = {
  /** Port to listen on (default: 3000) */
  port?: number;
  /** Engine configuration */
  engine?: EngineOptions;
};

type ParseParamResult = { success: true; value: string | number | boolean } | { success: false; error: string };

/**
 * Extract parameter placeholders from path (e.g., :image, :id)
 */
function extractPathParams(path: string): string[] {
  const matches = path.matchAll(/:(\w+)/g);
  return Array.from(matches, (match) => match[1]!).filter((name): name is string => name !== undefined);
}

/**
 * Parse and convert parameter value
 */
function parseParamValue(value: string | undefined, paramDef: RouteParamDefinition): ParseParamResult {
  if (value === undefined) {
    if (paramDef.required) {
      return { success: false, error: `Parameter ${paramDef.name || "unknown"} is required` };
    }
    return { success: true, value: undefined as unknown as string };
  }

  switch (paramDef.type) {
    case "string":
      return { success: true, value };
    case "number": {
      const num = Number(value);
      if (Number.isNaN(num)) {
        return {
          success: false,
          error: `Parameter ${paramDef.name || "unknown"} must be a number`,
        };
      }
      return { success: true, value: num };
    }
    case "boolean": {
      if (value === "true" || value === "1") {
        return { success: true, value: true };
      }
      if (value === "false" || value === "0") {
        return { success: true, value: false };
      }
      return {
        success: false,
        error: `Parameter ${paramDef.name || "unknown"} must be a boolean (true/false)`,
      };
    }
    default:
      return { success: false, error: `Unknown parameter type: ${paramDef.type}` };
  }
}

function resolveRoutePaths(route: AnyRouteDefinition, options?: RegisterOptions): string[] {
  const path = options?.path ?? route.suggestRoutePath;
  if (!path) {
    throw new Error(
      `Route ${route.name} must have either a path in RegisterOptions or suggestRoutePath in route definition`,
    );
  }
  return Array.isArray(path) ? path : [path];
}

/**
 * Extract format from path extension
 */
function extractFormatFromPath(path: string): Format {
  if (path.endsWith(".json")) {
    return "jsonfeed";
  }
  if (path.endsWith(".xml") || path.endsWith(".atom")) {
    return "atom";
  }
  // Default to atom if no extension
  return "atom";
}

/**
 * Remove format extension from path for route matching
 */
function removeFormatExtension(path: string): string {
  if (path.endsWith(".json") || path.endsWith(".xml") || path.endsWith(".atom")) {
    const lastDotIndex = path.lastIndexOf(".");
    if (lastDotIndex > 0) {
      return path.slice(0, lastDotIndex);
    }
  }
  return path;
}

/**
 * Get path for route matching, removing format extensions
 */
function getPathForRouteMatching(req: Request): string {
  const url = new URL(req.url);
  const pathname = url.pathname;
  return removeFormatExtension(pathname);
}

/**
 * Get format from request by extracting from original request URL
 */
function getFormatFromRequest(req: Request): Format {
  const url = new URL(req.url);
  const pathname = url.pathname;
  return extractFormatFromPath(pathname);
}

export class Server {
  private app: Hono;
  private engine: Engine;
  private port: number;
  private registeredRoutes: RegisteredRouteInfo[] = [];
  private registeredRouteIds = new Set<string>();

  constructor(options?: ServerOptions) {
    this.port = options?.port ?? 3000;
    this.engine = new Engine(options?.engine);
    this.app = new Hono({
      getPath: (req) => getPathForRouteMatching(req),
    });

    // Default routes
    this.app.get("/", (c) => {
      return c.json({
        message: "Anyfeed Server",
        version: "0.1.0",
      });
    });

    this.app.get("/health", (c) => {
      return c.json({
        status: "ok",
        timestamp: new Date().toISOString(),
      });
    });

    this.app.get("/_/modules", (c) => {
      return c.json({
        modules: this.registeredRoutes.map((r) => ({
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

    this.app.get("/_/request", async (c) => {
      const id = c.req.query("id");
      const paramsStr = c.req.query("params");
      const format = (c.req.query("format") as Format) || "atom";

      if (!id) {
        return c.json({ error: "Missing required parameter: id" }, 400);
      }

      // Find registered route by id
      const registeredRoute = this.registeredRoutes.find((r) => r.id === id);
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

      // Build feedUrl for the request
      const feedUrl = new URL(c.req.url).href;

      try {
        const result = await this.engine.execute(registeredRoute.route, {
          params,
          secrets: registeredRoute.secrets,
          format,
          feedUrl,
          routeId: id,
        });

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
      } catch (error) {
        console.error(`Route ${registeredRoute.route.name} execution failed:`, error);
        return c.json(
          {
            error: "Internal server error",
            message: error instanceof Error ? error.message : String(error),
          },
          500,
        );
      }
    });
  }

  /**
   * Register a route module
   */
  register(route: AnyRouteDefinition, options: RegisterOptions): this {
    const paths = resolveRoutePaths(route, options);
    const routeId = options.id;

    // Check for duplicate id
    if (this.registeredRouteIds.has(routeId)) {
      throw new Error(`Route id "${routeId}" is already registered. Use a unique id.`);
    }

    const routeParams = route.params ?? {};

    // Register handler for each path
    for (const basePath of paths) {
      const pathParams = extractPathParams(basePath);

      // Separate path params and query params
      const pathParamNames = new Set(pathParams);
      const queryParamNames = Object.keys(routeParams).filter((name) => !pathParamNames.has(name));

      this.app.get(basePath, async (c) => {
        const format = getFormatFromRequest(c.req.raw);

        const resolvedParams: Record<string, unknown> = {};
        const errors: string[] = [];

        const pathParamsFromContext = (c.req.param() ?? {}) as Record<string, string>;
        const queryParamsFromContext = c.req.query() ?? {};

        // Process path parameters
        for (const paramName of pathParams) {
          const paramDef = routeParams[paramName];
          if (!paramDef) {
            errors.push(`Path parameter ${paramName} is not defined in route.params`);
            continue;
          }

          const rawValue = pathParamsFromContext[paramName];
          const parseResult = parseParamValue(rawValue, paramDef);

          if (!parseResult.success) {
            errors.push(parseResult.error);
            continue;
          }

          resolvedParams[paramName] = parseResult.value;
        }

        // Process query parameters
        for (const paramName of queryParamNames) {
          const paramDef = routeParams[paramName];
          if (!paramDef) {
            continue;
          }

          const rawValue = queryParamsFromContext[paramName];
          const parseResult = parseParamValue(rawValue, paramDef);

          if (!parseResult.success) {
            errors.push(parseResult.error);
            continue;
          }

          if (rawValue !== undefined || !paramDef.required) {
            resolvedParams[paramName] = parseResult.value;
          }
        }

        // Check required parameters
        for (const [paramName, paramDef] of Object.entries(routeParams)) {
          if (paramDef?.required && resolvedParams[paramName] === undefined) {
            errors.push(`Required parameter ${paramDef.name || paramName} is not provided`);
          }
        }

        // Process secrets from RegisterOptions
        const routeSecrets = route.secrets ?? {};
        const providedSecrets = options?.secrets ?? {};
        const resolvedSecrets: Record<string, string> = {};
        const secretErrors: string[] = [];

        for (const [secretName, secretDef] of Object.entries(routeSecrets)) {
          const providedValue = providedSecrets[secretName];
          if (providedValue === undefined) {
            if (secretDef?.required) {
              secretErrors.push(`Required secret ${secretDef.name || secretName} is not provided in RegisterOptions`);
            }
          } else {
            resolvedSecrets[secretName] = providedValue;
          }
        }

        // Return 400 if there are errors
        if (errors.length > 0 || secretErrors.length > 0) {
          return c.json(
            {
              error: "Validation failed",
              details: [...errors, ...secretErrors],
            },
            400,
          );
        }

        const feedUrl = new URL(c.req.url).href;

        try {
          const result = await this.engine.execute(route, {
            params: resolvedParams,
            secrets: Object.keys(routeSecrets).length > 0 ? resolvedSecrets : undefined,
            format,
            feedUrl,
            routeId,
          });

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
      });
    }

    this.registeredRoutes.push({
      id: routeId,
      paths,
      route,
      secrets: options.secrets,
    });
    this.registeredRouteIds.add(routeId);

    return this;
  }

  /**
   * Get all registered routes
   */
  getRegisteredRoutes(): RegisteredRouteInfo[] {
    return [...this.registeredRoutes];
  }

  /**
   * Start the server
   */
  start(): void {
    Bun.serve({
      port: this.port,
      fetch: this.app.fetch,
    });

    console.log(`🚀 Server is running at http://localhost:${this.port}`);
    this.printRegisteredRoutes();
  }

  /**
   * Print registered routes in a formatted table
   */
  private printRegisteredRoutes(): void {
    const routes = this.registeredRoutes;

    if (routes.length === 0) {
      console.log("\n📋 Registered Routes: (no routes registered)");
      console.log();
      return;
    }

    console.log("\n📋 Registered Modules:");

    // Calculate column widths
    const idWidth = Math.max("ID".length, ...routes.map((r) => r.id.length));
    const nameWidth = Math.max("Name".length, ...routes.map((r) => r.route.name.length));
    const pathWidth = Math.max("Path".length, ...routes.flatMap((r) => r.paths.map((p) => p.length)));
    const descWidth = Math.max("Description".length, ...routes.map((r) => (r.route.description || "-").length));

    // Table border characters
    const h = "─";
    const v = "│";
    const tl = "┌";
    const tr = "┐";
    const bl = "└";
    const br = "┘";
    const tm = "┬";
    const bm = "┴";
    const lm = "├";
    const rm = "┤";
    const mm = "┼";

    const hLine = (left: string, middle: string, right: string) =>
      left +
      h.repeat(idWidth + 2) +
      middle +
      h.repeat(nameWidth + 2) +
      middle +
      h.repeat(pathWidth + 2) +
      middle +
      h.repeat(descWidth + 2) +
      right;

    // Header
    console.log(hLine(tl, tm, tr));
    console.log(
      v +
        " ID".padEnd(idWidth + 2) +
        v +
        " Name".padEnd(nameWidth + 2) +
        v +
        " Path".padEnd(pathWidth + 2) +
        v +
        " Description".padEnd(descWidth + 2) +
        v,
    );
    console.log(hLine(lm, mm, rm));

    // Rows - each path on its own line
    for (const r of routes) {
      for (let i = 0; i < r.paths.length; i++) {
        const isFirstRow = i === 0;
        console.log(
          v +
            ` ${isFirstRow ? r.id : ""}`.padEnd(idWidth + 2) +
            v +
            ` ${isFirstRow ? r.route.name : ""}`.padEnd(nameWidth + 2) +
            v +
            ` ${r.paths[i]}`.padEnd(pathWidth + 2) +
            v +
            ` ${isFirstRow ? r.route.description || "-" : ""}`.padEnd(descWidth + 2) +
            v,
        );
      }
    }

    // Footer
    console.log(hLine(bl, bm, br));
    console.log();
  }
}

export type { EngineOptions } from "@anyfeed/engine";
