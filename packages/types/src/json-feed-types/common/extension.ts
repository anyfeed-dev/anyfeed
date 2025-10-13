type ExtensionEntry = string | number | boolean;

export type Extension = Record<`_${string}`, Record<string, ExtensionEntry | ExtensionEntry[]>>;
