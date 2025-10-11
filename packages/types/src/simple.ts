import { z } from "zod";

export const SimpleRenderModeSchema = z.enum(["static", "dynamic"]);
export type SimpleRenderMode = z.infer<typeof SimpleRenderModeSchema>;

export const SimpleHttpMethodSchema = z.enum(["GET", "HEAD", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"]);
export type SimpleHttpMethod = z.infer<typeof SimpleHttpMethodSchema>;

const SimpleHeadersSchema = z.record(z.string(), z.string());
const SimpleQueryValueSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);
const SimpleQueryParamsSchema = z.record(z.string(), SimpleQueryValueSchema);

export const SimpleGetHtmlParamsSchema = z
  .object({
    url: z.string().url(),
    render: SimpleRenderModeSchema.optional(),
    headers: SimpleHeadersSchema.optional(),
    query: SimpleQueryParamsSchema.optional(),
  })
  .strict();
export type SimpleGetHtmlParams = z.infer<typeof SimpleGetHtmlParamsSchema>;
export type SimpleGetHtmlOptions = Omit<z.input<typeof SimpleGetHtmlParamsSchema>, "url">;

export const SimpleGetJsonParamsSchema = z
  .object({
    url: z.string().url(),
    method: SimpleHttpMethodSchema.default("GET"),
    headers: SimpleHeadersSchema.optional(),
    query: SimpleQueryParamsSchema.optional(),
    body: z.unknown().optional(),
  })
  .strict();
export type SimpleGetJsonParams = z.infer<typeof SimpleGetJsonParamsSchema>;
export type SimpleGetJsonOptions = Omit<z.input<typeof SimpleGetJsonParamsSchema>, "url">;

export const SimpleExtractDataFromHtmlParamsSchema = z
  .object({
    selector: z.string().min(1),
    attribute: z.string().min(1).optional(),
    all: z.boolean().optional(),
    from: z.string().min(1).optional(),
  })
  .strict();
export type SimpleExtractDataFromHtmlParams = z.infer<typeof SimpleExtractDataFromHtmlParamsSchema>;

export const SimpleActionNameSchema = z.enum(["get-html", "get-json", "extract-data-from-html"]);
export type SimpleActionName = z.infer<typeof SimpleActionNameSchema>;

export const SimpleGetHtmlActionSchema = z.object({
  action: z.literal("get-html"),
  params: SimpleGetHtmlParamsSchema,
});
export type SimpleGetHtmlAction = z.infer<typeof SimpleGetHtmlActionSchema>;

export const SimpleGetJsonActionSchema = z.object({
  action: z.literal("get-json"),
  params: SimpleGetJsonParamsSchema,
});
export type SimpleGetJsonAction = z.infer<typeof SimpleGetJsonActionSchema>;

export const SimpleExtractDataFromHtmlActionSchema = z.object({
  action: z.literal("extract-data-from-html"),
  params: SimpleExtractDataFromHtmlParamsSchema,
});
export type SimpleExtractDataFromHtmlAction = z.infer<typeof SimpleExtractDataFromHtmlActionSchema>;

export const SimpleActionSchema = z.discriminatedUnion("action", [
  SimpleGetHtmlActionSchema,
  SimpleGetJsonActionSchema,
  SimpleExtractDataFromHtmlActionSchema,
]);
export type SimpleAction = z.infer<typeof SimpleActionSchema>;

export const SimpleActionsSchema = z.array(SimpleActionSchema).min(1);
export type SimpleActions = z.infer<typeof SimpleActionsSchema>;

const SimpleRouteCoreSchema = z
  .object({
    name: z.string().min(1),
    description: z.string().min(1).optional(),
    actions: SimpleActionsSchema,
  })
  .strict();

export const SimpleRouteDefinitionSchema = SimpleRouteCoreSchema.extend({
  type: z.literal("simple"),
});
export type SimpleRouteDefinition = z.infer<typeof SimpleRouteDefinitionSchema>;

export const SimpleRouteConfigSchema = SimpleRouteDefinitionSchema.omit({ type: true });
export type SimpleRouteConfig = z.infer<typeof SimpleRouteConfigSchema>;

export const RouteDefinitionSchema = SimpleRouteDefinitionSchema;
export type RouteDefinition = z.infer<typeof RouteDefinitionSchema>;
