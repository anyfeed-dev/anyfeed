import { type RouteDefinition, RouteDefinitionSchema } from "@anyfeed/types";

export const defineRoute = <T extends RouteDefinition>(definition: T): T => {
  RouteDefinitionSchema.parse(definition);
  return definition;
};
