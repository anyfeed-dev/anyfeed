import type { Simplify } from "type-fest";

type RouteParamType = "string" | "number" | "boolean";

type RouteParamDefinition = {
  name?: string;
  type: RouteParamType;
  required?: boolean;
  description?: string;
  placeholder?: string;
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

type RouteActionContext<Params> = {
  params: ResolvedParams<Params>;
};

type RouteParamsMap = Record<string, RouteParamDefinition>;

type RouteDefinitionRest = {
  name: string;
  description?: string;
  url?: string;
  suggestRoutePath?: string;
};

type AllowedRouteKey = keyof RouteDefinitionRest | "params" | "actions" | "suggestRoutePath";

type EnforceAllowedKeys<T> = Simplify<
  T & {
    [Key in Exclude<keyof T, AllowedRouteKey>]?: never;
  }
>;

type RouteDefinitionWithParams<Params extends RouteParamsMap, RestArgs extends unknown[], ReturnValue> = Simplify<
  EnforceAllowedKeys<
    RouteDefinitionRest & {
      params: Params;
      actions: (ctx: RouteActionContext<Params>, ...args: RestArgs) => ReturnValue;
    }
  >
>;

type RouteDefinitionWithoutParams<RestArgs extends unknown[], ReturnValue> = Simplify<
  EnforceAllowedKeys<
    RouteDefinitionRest & {
      params?: undefined;
      actions: (ctx: RouteActionContext<undefined>, ...args: RestArgs) => ReturnValue;
    }
  >
>;

export function defineRoute<
  const Params extends Record<string, RouteParamDefinition>,
  const RestArgs extends unknown[],
  ReturnValue,
>(
  definition: RouteDefinitionWithParams<Params, RestArgs, ReturnValue>,
): RouteDefinitionWithParams<Params, RestArgs, ReturnValue>;

export function defineRoute<const RestArgs extends unknown[], ReturnValue>(
  definition: RouteDefinitionWithoutParams<RestArgs, ReturnValue>,
): RouteDefinitionWithoutParams<RestArgs, ReturnValue>;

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
  // biome-ignore lint/suspicious/noExplicitAny: needed for compatibility with any route
  actions: (...args: any[]) => unknown;
};

export type { RouteActionContext, RouteParamDefinition };
