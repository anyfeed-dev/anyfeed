import { Engine, type Format } from "@anyfeed/engine";
import type { AnyRouteDefinition, RouteParamDefinition } from "@anyfeed/platform";
import type { Hono } from "hono";

const engine = new Engine(
  process.env.CACHE_REDIS_URI
    ? {
        cache: {
          client: new Bun.RedisClient(process.env.CACHE_REDIS_URI),
          ttl: process.env.CACHE_EXPIRE ? Number(process.env.CACHE_EXPIRE) : undefined,
        },
      }
    : undefined,
);

export type RegisterOptions = {
  /** Unique identifier for this route registration */
  id: string;
  path?: string;
  secrets?: Record<string, string>;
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

function resolveRoutePath(route: AnyRouteDefinition, options?: RegisterOptions): string {
  const path = options?.path ?? route.suggestRoutePath;
  if (!path) {
    throw new Error(
      `Route ${route.name} must have either a path in RegisterOptions or suggestRoutePath in route definition`,
    );
  }
  return path;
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
    // Find the last dot before the extension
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
export function getPathForRouteMatching(req: Request): string {
  const url = new URL(req.url);
  const pathname = url.pathname;
  // Remove extension for route matching
  return removeFormatExtension(pathname);
}

/**
 * Get format from request by extracting from original request URL
 */
export function getFormatFromRequest(req: Request): Format {
  const url = new URL(req.url);
  const pathname = url.pathname;
  return extractFormatFromPath(pathname);
}

function registerRoute(app: Hono, route: AnyRouteDefinition, options: RegisterOptions): void {
  const basePath = resolveRoutePath(route, options);
  const routeId = options.id;
  const pathParams = extractPathParams(basePath);
  const routeParams = route.params ?? {};

  // Separate path params and query params
  const pathParamNames = new Set(pathParams);
  const queryParamNames = Object.keys(routeParams).filter((name) => !pathParamNames.has(name));

  // Register route (getPath will handle extension removal for matching)
  app.get(basePath, async (c) => {
    const format = getFormatFromRequest(c.req.raw);

    const resolvedParams: Record<string, unknown> = {};
    const errors: string[] = [];

    // Hono context structure: c.req.param() for path params, c.req.query() for query params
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

      // Only add if value is provided or parameter is not required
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

    // Get format from request (extracted by getPathForRouteMatching from path extension)
    // This format is equivalent to x-anyfeed-format header
    // Get feedUrl from request URL
    const feedUrl = new URL(c.req.url).href;
    // Call actions function
    try {
      const result = await engine.execute(route, {
        params: resolvedParams,
        secrets: Object.keys(routeSecrets).length > 0 ? resolvedSecrets : undefined,
        format,
        feedUrl,
        routeId,
      });
      // Handle different result types:
      // type: "jsonfeed" -> jsonfeed format (return JSON)
      // type: "atom" -> atom format (return XML)
      if (result.type === "jsonfeed") {
        // jsonfeed format: Return JSON object with application/feed+json MIME type
        return c.text(JSON.stringify(result.jsonfeed), 200, {
          "Content-Type": "application/feed+json; charset=utf-8",
        });
      }
      if (result.type === "atom") {
        // atom format: Return XML string with appropriate content type
        return c.text(result.atom, 200, {
          "Content-Type": "application/atom+xml; charset=utf-8",
        });
      }
      // Fallback (should not happen)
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

type RegisterFunction = (route: AnyRouteDefinition, options: RegisterOptions) => void;

export type RegisteredRouteInfo = {
  id: string;
  name: string;
  path: string;
  description?: string;
};

/**
 * Load routes from dynamic modules
 */
export function loadRoutesFromDynamicModules(
  app: Hono,
  callback: (register: RegisterFunction) => void,
): RegisteredRouteInfo[] {
  const registeredRoutes: RegisteredRouteInfo[] = [];
  const register: RegisterFunction = (route, options) => {
    const path = resolveRoutePath(route, options);
    registerRoute(app, route, options);
    registeredRoutes.push({
      id: options.id,
      name: route.name,
      path,
      description: route.description,
    });
  };
  callback(register);
  return registeredRoutes;
}
