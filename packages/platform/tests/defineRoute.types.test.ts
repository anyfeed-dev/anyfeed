import type { IsEqual, Promisable } from "type-fest";

import { defineRoute, type Result, type RouteParamDefinition } from "../src";

type Expect<T extends true> = T;
type ExpectFalse<T extends false> = T;
type IsAny<T> = 0 extends 1 & T ? true : false;

const requiredRoute = defineRoute({
  name: "required",
  params: {
    image: {
      type: "string" as const,
      required: true,
    },
  },
  actions: async (ctx) => {
    const value: string = ctx.params.image;
    return {
      feed: { title: "Test Feed" },
      items: [{ id: value, contentText: value }],
    };
  },
});

type RequiredCtx = Parameters<typeof requiredRoute.actions>[0];
type _requiredCtxNotAny = ExpectFalse<IsAny<RequiredCtx>>;
// @ts-expect-error number is not assignable to inferred string param
const _requiredCtxValue: RequiredCtx = { params: { image: 123 }, secrets: {} };

const optionalRoute = defineRoute({
  name: "optional",
  params: {
    tag: {
      type: "string" as const,
    },
  },
  actions: (ctx) => ({
    feed: { title: "Test Feed" },
    items: ctx.params.tag ? [{ id: ctx.params.tag, contentText: ctx.params.tag }] : [],
  }),
});

const _optionalAssign: Promisable<Result> = optionalRoute.actions({ params: { tag: "optional" }, secrets: {} });

const numericRoute = defineRoute({
  name: "numeric",
  params: {
    count: {
      type: "number" as const,
      required: true,
    },
    published: {
      type: "boolean" as const,
    },
  },
  actions: (ctx) => ({
    feed: { title: "Test Feed" },
    items: [{ id: String(ctx.params.count), contentText: String(ctx.params.count) }],
  }),
});

numericRoute.actions({ params: { count: 1, published: true }, secrets: {} });
// @ts-expect-error missing required count param
numericRoute.actions({ params: { published: true }, secrets: {} });

const unknownRoute = defineRoute({
  name: "unknown",
  params: {
    custom: {
      type: "boolean" as const,
    },
  },
  actions: (ctx) => ({
    feed: { title: "Test Feed" },
    items: ctx.params.custom ? [{ id: "1", contentText: "true" }] : [],
  }),
});

const _unknownValue: Promisable<Result> = unknownRoute.actions({ params: { custom: true }, secrets: {} });

const withRestArgs = defineRoute({
  name: "with-rest",
  params: {
    image: {
      type: "string" as const,
      required: true,
    },
  },
  actions: (ctx, limit: number, verbose?: boolean) => {
    const _slug: string = ctx.params.image;
    return {
      feed: { title: "Test Feed" },
      items: [{ id: ctx.params.image, contentText: `${ctx.params.image}-${limit}-${verbose}` }],
    };
  },
});

const _withRestAssignment: (
  ctx: { params: { image: string }; secrets: Record<string, never> },
  limit: number,
  verbose?: boolean,
) => Promisable<Result> = withRestArgs.actions;

const noParamsRoute = defineRoute({
  name: "no-params",
  params: {},
  actions: (_ctx) => ({
    feed: { title: "Test Feed" },
    items: [],
  }),
});

type NoParamsCtx = Parameters<typeof noParamsRoute.actions>[0];
type _noParamsCtxParams = Expect<IsEqual<NoParamsCtx["params"], Record<string, never>>>;
// secrets should be empty record when no secrets are defined
type _noParamsCtxSecretsEmpty = ExpectFalse<IsAny<NoParamsCtx["secrets"]>>;

const withSecretsRoute = defineRoute({
  name: "with-secrets",
  params: {
    image: {
      type: "string" as const,
      required: true,
    },
  },
  secrets: {
    apiKey: {
      name: "API Key",
      required: true,
      description: "API key for authentication",
    },
    token: {
      name: "Token",
      description: "Optional token",
    },
  },
  actions: async (ctx) => {
    const imageValue: string = ctx.params.image;
    const apiKey: string = ctx.secrets.apiKey;
    const token: string | undefined = ctx.secrets.token;
    return {
      feed: { title: "Test Feed" },
      items: [{ id: imageValue, contentText: `${imageValue}-${apiKey}-${token ?? "no-token"}` }],
    };
  },
});

type WithSecretsCtx = Parameters<typeof withSecretsRoute.actions>[0];
type _withSecretsCtxApiKey = Expect<IsEqual<WithSecretsCtx["secrets"]["apiKey"], string>>;
type _withSecretsCtxToken = Expect<IsEqual<WithSecretsCtx["secrets"]["token"], string | undefined>>;
const _withSecretsMissing: WithSecretsCtx = {
  params: { image: "test" },
  secrets: { apiKey: "test", token: undefined },
};

const secretsOnlyRoute = defineRoute({
  name: "secrets-only",
  secrets: {
    password: {
      name: "Password",
      required: true,
    },
  },
  actions: async (ctx) => {
    const password: string = ctx.secrets.password;
    return {
      feed: { title: "Test Feed" },
      items: [{ id: "1", contentText: password }],
    };
  },
});

type SecretsOnlyCtx = Parameters<typeof secretsOnlyRoute.actions>[0];
type _secretsOnlyCtxParams = Expect<IsEqual<SecretsOnlyCtx["params"], Record<string, never>>>;
type _secretsOnlyCtxPassword = Expect<IsEqual<SecretsOnlyCtx["secrets"]["password"], string>>;

// @ts-expect-error Only known route keys are allowed
defineRoute({
  name: "invalid",
  params: {},
  url: "https://example.com",
  extra: true,
  actions: () => ({
    feed: { title: "Test Feed" },
    items: [],
  }),
});

const assertParams = <Params extends Record<string, RouteParamDefinition>>(params: Params) => params;

assertParams({
  // @ts-expect-error params definitions must declare a type
  test: {},
});
