type Simplify<T> = { [K in keyof T]: T[K] } & {};

type RouteParamType = "string" | "number" | "boolean";

type RouteParamDefinition = {
  type?: RouteParamType;
  required?: boolean;
} & Record<string, unknown>;

type ResolvedParamType<Param> = Param extends { type: infer Type }
  ? Type extends RouteParamType
    ? Type extends "string"
      ? string
      : Type extends "number"
        ? number
        : Type extends "boolean"
          ? boolean
          : unknown
    : unknown
  : unknown;

type ResolvedParams<Params> = Params extends Record<string, RouteParamDefinition>
  ? Simplify<
      {
        [Key in keyof Params as Params[Key] extends { required: true } ? Key : never]: ResolvedParamType<Params[Key]>;
      } & {
        [Key in keyof Params as Params[Key] extends { required: true } ? never : Key]?: ResolvedParamType<Params[Key]>;
      }
    >
  : Record<string, never>;

type RouteActionContext<Params> = {
  params: ResolvedParams<Params>;
};

type WithoutRouteKeys<T> = Omit<T, "params" | "actions">;

export function defineRoute<
  const Params extends Record<string, RouteParamDefinition>,
  const AdditionalArgs extends readonly unknown[],
  ReturnValue,
  const Rest extends Record<string, unknown>,
>(
  definition: Simplify<
    WithoutRouteKeys<Rest> & {
      params: Params;
      actions: (ctx: RouteActionContext<Params>, ...args: AdditionalArgs) => ReturnValue;
    }
  >,
): Simplify<
  WithoutRouteKeys<Rest> & {
    params: Params;
    actions: (ctx: RouteActionContext<Params>, ...args: AdditionalArgs) => ReturnValue;
  }
>;

export function defineRoute<
  const AdditionalArgs extends readonly unknown[],
  ReturnValue,
  const Rest extends Record<string, unknown>,
>(
  definition: Simplify<
    WithoutRouteKeys<Rest> & {
      params?: undefined;
      actions: (ctx: RouteActionContext<undefined>, ...args: AdditionalArgs) => ReturnValue;
    }
  >,
): Simplify<
  WithoutRouteKeys<Rest> & {
    params?: undefined;
    actions: (ctx: RouteActionContext<undefined>, ...args: AdditionalArgs) => ReturnValue;
  }
>;

export function defineRoute<const Definition>(definition: Definition): Definition;

export function defineRoute(definition: unknown) {
  return definition;
}
