import type { ExtensionMap } from "../common";

//biome-ignore lint/complexity/noBannedTypes: use {} as default param
export type Hub<Extensions extends ExtensionMap = {}> = Extensions["hub"] & {
  type: string;
  url: string;
};
