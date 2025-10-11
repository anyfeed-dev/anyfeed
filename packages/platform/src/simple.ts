import type {
  RouteDefinition,
  SimpleAction,
  SimpleExtractDataFromHtmlAction,
  SimpleExtractDataFromHtmlParams,
  SimpleGetHtmlAction,
  SimpleGetHtmlOptions,
  SimpleGetJsonAction,
  SimpleGetJsonOptions,
  SimpleRouteConfig,
} from "@anyfeed/types";
import {
  SimpleActionsSchema,
  SimpleExtractDataFromHtmlActionSchema,
  SimpleExtractDataFromHtmlParamsSchema,
  SimpleGetHtmlActionSchema,
  SimpleGetHtmlParamsSchema,
  SimpleGetJsonActionSchema,
  SimpleGetJsonParamsSchema,
  SimpleRouteConfigSchema,
} from "@anyfeed/types";

export const defineSimpleRoute = (config: SimpleRouteConfig): RouteDefinition => {
  const parsed = SimpleRouteConfigSchema.parse(config);
  return { ...parsed, type: "simple" } satisfies RouteDefinition;
};

export const defineSimpleActions = <T extends SimpleAction[]>(actions: T): T => {
  SimpleActionsSchema.parse(actions);
  return actions;
};

export const getHtml = (url: string, options: SimpleGetHtmlOptions = {}): SimpleGetHtmlAction => {
  const params = SimpleGetHtmlParamsSchema.parse({ url, ...options });
  const action: SimpleGetHtmlAction = { action: "get-html", params };
  return SimpleGetHtmlActionSchema.parse(action);
};

export const getJson = (url: string, options: SimpleGetJsonOptions = {}): SimpleGetJsonAction => {
  const params = SimpleGetJsonParamsSchema.parse({ url, ...options });
  const action: SimpleGetJsonAction = { action: "get-json", params };
  return SimpleGetJsonActionSchema.parse(action);
};

export const extractDataFromHtml = (
  selector: string,
  options: Omit<SimpleExtractDataFromHtmlParams, "selector"> = {},
): SimpleExtractDataFromHtmlAction => {
  const params = SimpleExtractDataFromHtmlParamsSchema.parse({
    selector,
    ...options,
  });
  const action: SimpleExtractDataFromHtmlAction = {
    action: "extract-data-from-html",
    params,
  };
  return SimpleExtractDataFromHtmlActionSchema.parse(action);
};
