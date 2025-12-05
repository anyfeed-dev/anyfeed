import { execute, type Format } from "@anyfeed/engine";
import type { AnyRouteDefinition, RouteParamDefinition } from "@anyfeed/platform";
import type { AnyElysia } from "elysia";

export type RegisterOptions = {
  path?: string;
  format?: Format;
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

function registerRoute(app: AnyElysia, route: AnyRouteDefinition, options?: RegisterOptions): void {
  const basePath = resolveRoutePath(route, options);
  const format = options?.format ?? "atom";
  const pathParams = extractPathParams(basePath);
  const routeParams = route.params ?? {};

  // Separate path params and query params
  const pathParamNames = new Set(pathParams);
  const queryParamNames = Object.keys(routeParams).filter((name) => !pathParamNames.has(name));

  // Create route handler factory
  const createHandler = (handlerFormat: Format) => {
    return async (context: any) => {
      const resolvedParams: Record<string, unknown> = {};
      const errors: string[] = [];

      // Elysia context structure: { params, query, body, ... }
      const pathParamsFromContext = context.params ?? {};
      const queryParamsFromContext = context.query ?? {};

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

      // Return 400 if there are errors
      if (errors.length > 0) {
        return new Response(
          JSON.stringify({
            error: "Parameter validation failed",
            details: errors,
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      // Call actions function
      try {
        const result = await execute(route, { params: resolvedParams, format: handlerFormat });
        return result;
      } catch (error) {
        console.error(`Route ${route.name} execution failed:`, error);
        return new Response(
          JSON.stringify({
            error: "Internal server error",
            message: error instanceof Error ? error.message : String(error),
          }),
          {
            status: 500,
            headers: { "Content-Type": "application/json" },
          },
        );
      }
    };
  };

  // Register routes based on format
  if (format === "atom") {
    // {path} -> atom
    app.get(basePath, createHandler("atom"));
    // {path}.xml -> atom
    app.get(`${basePath}.xml`, createHandler("atom"));
    // {path}.atom -> atom
    app.get(`${basePath}.atom`, createHandler("atom"));
  } else if (format === "jsonfeed") {
    // {path}.json -> jsonfeed
    app.get(`${basePath}.json`, createHandler("jsonfeed"));
  }
}

type RegisterFunction = (route: AnyRouteDefinition, options?: RegisterOptions) => void;

export type RegisteredRouteInfo = {
  name: string;
  path: string;
  description?: string;
};

/**
 * Load routes from dynamic modules
 */
export function loadRoutesFromDynamicModules(
  app: AnyElysia,
  callback: (register: RegisterFunction) => void,
): RegisteredRouteInfo[] {
  const registeredRoutes: RegisteredRouteInfo[] = [];
  const register: RegisterFunction = (route, options) => {
    const path = resolveRoutePath(route, options);
    registerRoute(app, route, options);
    registeredRoutes.push({
      name: route.name,
      path,
      description: route.description,
    });
  };
  callback(register);
  return registeredRoutes;
}
