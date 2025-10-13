import type { Extension } from "./extension";

export type ExtensionMap = Partial<Record<"feed" | "author" | "item" | "attachment" | "hub", Extension>>;
