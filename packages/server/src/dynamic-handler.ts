import type { Engine, Format } from "@anyfeed/engine";
import type { Context } from "hono";
import { z } from "zod";
import { executeAndRespond } from "./execute-handler";
import type { RegisteredRouteInfo } from "./index";

// ===== Zod Schemas =====

/** Module source schema - fetch data from a registered module */
const ModuleSourceSchema = z.object({
  type: z.literal("module"),
  /** Module ID, corresponds to id returned by /_/modules */
  id: z.string().min(1, "source.id must be a non-empty string"),
  /** Parameters to pass to the module */
  params: z.record(z.string(), z.unknown()).optional(),
});

/** Source schema (Phase 1: only ModuleSource) */
const SourceSchema = ModuleSourceSchema;

/** Output configuration schema */
const OutputConfigSchema = z.object({
  /** Limit the number of items returned */
  limit: z.number().int().positive("output.limit must be a positive integer").optional(),
});

/** Dynamic request schema */
const DynamicRequestSchema = z.object({
  /** Data source configuration */
  source: SourceSchema,
  /** Output configuration */
  output: OutputConfigSchema.optional(),
});

// ===== Type Definitions (inferred from schemas) =====

export type ModuleSource = z.infer<typeof ModuleSourceSchema>;
export type Source = z.infer<typeof SourceSchema>;
export type OutputConfig = z.infer<typeof OutputConfigSchema>;
export type DynamicRequest = z.infer<typeof DynamicRequestSchema>;

// ===== Validation =====

type ValidationResult<T> = { success: true; data: T } | { success: false; error: string; path?: string };

function validateDynamicRequest(input: unknown): ValidationResult<DynamicRequest> {
  const result = DynamicRequestSchema.safeParse(input);

  if (result.success) {
    return { success: true, data: result.data };
  }

  // Extract the first error
  const firstIssue = result.error.issues[0];
  const path = firstIssue?.path.join(".") || undefined;
  const message = firstIssue?.message || "Validation failed";

  return {
    success: false,
    error: message,
    path: path || undefined,
  };
}

// ===== Handler =====

export type DynamicHandlerContext = {
  engine: Engine;
  getRegisteredRoutes: () => RegisteredRouteInfo[];
};

/**
 * Parse the request JSON from either query string (GET) or body (POST)
 */
export async function parseRequestJson(c: Context): Promise<ValidationResult<DynamicRequest>> {
  let rawJson: unknown;

  if (c.req.method === "POST") {
    try {
      rawJson = await c.req.json();
    } catch {
      return { success: false, error: "Invalid JSON in request body" };
    }
  } else {
    // GET request - parse from query string
    const requestStr = c.req.query("request");
    if (!requestStr) {
      return { success: false, error: "Missing required parameter: request" };
    }

    try {
      rawJson = JSON.parse(requestStr);
    } catch {
      return { success: false, error: "Invalid JSON in request parameter" };
    }
  }

  return validateDynamicRequest(rawJson);
}

/**
 * Handle dynamic request
 */
export async function handleDynamicRequest(c: Context, ctx: DynamicHandlerContext): Promise<Response> {
  const format = (c.req.query("format") as Format) || "atom";

  // Parse and validate request
  const parseResult = await parseRequestJson(c);
  if (!parseResult.success) {
    return c.json(
      {
        error: parseResult.path ? "invalid_schema" : "invalid_json",
        message: parseResult.error,
        path: parseResult.path,
      },
      400,
    );
  }

  const request = parseResult.data;

  // Find the module
  const registeredRoute = ctx.getRegisteredRoutes().find((r) => r.id === request.source.id);
  if (!registeredRoute) {
    return c.json(
      {
        error: "module_not_found",
        message: `Module with id "${request.source.id}" not found`,
      },
      404,
    );
  }

  const feedUrl = new URL(c.req.url).href;

  // Execute the route
  const response = await executeAndRespond(c, ctx.engine, {
    route: registeredRoute.route,
    params: request.source.params ?? {},
    secrets: registeredRoute.secrets,
    format,
    feedUrl,
    routeId: request.source.id,
    limit: request.output?.limit,
  });

  return response;
}
