import type { Promisable, Simplify } from "type-fest";
import type { Feed, FeedItem } from "./feed";

type RouteParamType = "string" | "number" | "boolean";

type RouteParamDefinition = {
  name?: string;
  type: RouteParamType;
  required?: boolean;
  description?: string;
  placeholder?: string;
};

type RouteSecretDefinition = {
  name?: string;
  required?: boolean;
  description?: string;
};

type ResolveParamValue<Param extends RouteParamDefinition> = Param["type"] extends "string"
  ? string
  : Param["type"] extends "number"
    ? number
    : Param["type"] extends "boolean"
      ? boolean
      : unknown;

type RequiredParamKeys<Params extends Record<string, RouteParamDefinition>> = {
  [Key in keyof Params]-?: Params[Key] extends { required: true } ? Key : never;
}[keyof Params];

type OptionalParamKeys<Params extends Record<string, RouteParamDefinition>> = Exclude<
  keyof Params,
  RequiredParamKeys<Params>
>;

type ResolvedParams<Params> = [Params] extends [Record<string, RouteParamDefinition>]
  ? keyof Params extends never
    ? Record<string, never>
    : Simplify<
        { [Key in RequiredParamKeys<Params>]: ResolveParamValue<Params[Key]> } & {
          [Key in OptionalParamKeys<Params>]?: ResolveParamValue<Params[Key]>;
        }
      >
  : Record<string, never>;

type RequiredSecretKeys<Secrets extends Record<string, RouteSecretDefinition>> = {
  [Key in keyof Secrets]-?: Secrets[Key] extends { required: true } ? Key : never;
}[keyof Secrets];

type OptionalSecretKeys<Secrets extends Record<string, RouteSecretDefinition>> = Exclude<
  keyof Secrets,
  RequiredSecretKeys<Secrets>
>;

type ResolvedSecrets<Secrets> = [Secrets] extends [Record<string, RouteSecretDefinition>]
  ? keyof Secrets extends never
    ? Record<string, never>
    : Simplify<
        { [Key in RequiredSecretKeys<Secrets>]: string } & {
          [Key in OptionalSecretKeys<Secrets>]?: string;
        }
      >
  : Record<string, never>;

type RouteActionContext<Params, Secrets = Record<string, never>> = {
  params: ResolvedParams<Params>;
  secrets: ResolvedSecrets<Secrets>;
};

type RouteParamsMap = Record<string, RouteParamDefinition>;
type RouteSecretsMap = Record<string, RouteSecretDefinition>;

/**
 * Result type
 */
export type Result = {
  /** Feed object */
  feed: Feed;
  /** List of items in the feed */
  items: FeedItem[];
};

type RouteDefinitionRest = {
  name: string;
  description?: string;
  url?: string;
  suggestRoutePath?: string;
};

type AllowedRouteKey = keyof RouteDefinitionRest | "params" | "secrets" | "actions" | "suggestRoutePath";

type EnforceAllowedKeys<T> = Simplify<
  T & {
    [Key in Exclude<keyof T, AllowedRouteKey>]?: never;
  }
>;

type RouteDefinitionWithParams<
  Params extends RouteParamsMap,
  Secrets extends RouteSecretsMap | undefined,
  RestArgs extends unknown[],
> = Simplify<
  EnforceAllowedKeys<
    RouteDefinitionRest & {
      params: Params;
      secrets?: Secrets;
      actions: (
        ctx: RouteActionContext<Params, Secrets extends undefined ? Record<string, never> : Secrets>,
        ...args: RestArgs
      ) => Promisable<Result>;
    }
  >
>;

type RouteDefinitionWithoutParams<Secrets extends RouteSecretsMap | undefined, RestArgs extends unknown[]> = Simplify<
  EnforceAllowedKeys<
    RouteDefinitionRest & {
      params?: undefined;
      secrets?: Secrets;
      actions: (
        ctx: RouteActionContext<undefined, Secrets extends undefined ? Record<string, never> : Secrets>,
        ...args: RestArgs
      ) => Promisable<Result>;
    }
  >
>;

export function defineRoute<
  const Params extends Record<string, RouteParamDefinition>,
  const Secrets extends Record<string, RouteSecretDefinition> | undefined,
  const RestArgs extends unknown[],
>(
  definition: RouteDefinitionWithParams<Params, Secrets, RestArgs>,
): RouteDefinitionWithParams<Params, Secrets, RestArgs>;

export function defineRoute<
  const Secrets extends Record<string, RouteSecretDefinition> | undefined,
  const RestArgs extends unknown[],
>(definition: RouteDefinitionWithoutParams<Secrets, RestArgs>): RouteDefinitionWithoutParams<Secrets, RestArgs>;

export function defineRoute(definition: unknown) {
  return definition;
}

/**
 * Loose type for runtime processing.
 * Can accept any route created by defineRoute.
 */
export type AnyRouteDefinition = {
  name: string;
  description?: string;
  url?: string;
  suggestRoutePath?: string;
  params?: Record<string, RouteParamDefinition>;
  secrets?: Record<string, RouteSecretDefinition>;
  // biome-ignore lint/suspicious/noExplicitAny: needed for compatibility with any route
  actions: (...args: any[]) => Promisable<Result>;
};

export type { RouteActionContext, RouteParamDefinition, RouteSecretDefinition };
