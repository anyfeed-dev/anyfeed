import type { AnyRouteDefinition } from "@anyfeed/platform";
import { Executor, type ExecutorOptions, type RedisCacheConfig } from "./executor/index";
import { type Format, Transformer, type TransformResult } from "./transformer/index";

export type { Format, TransformResult, RedisCacheConfig };

export type ExecuteResult = TransformResult;

export type EngineOptions = ExecutorOptions;

export class Engine {
  private executor: Executor;
  private transformer: Transformer;

  constructor(options?: EngineOptions) {
    this.executor = new Executor(options);
    this.transformer = new Transformer();
  }

  async execute(
    route: AnyRouteDefinition,
    options: {
      params: Record<string, unknown>;
      secrets?: Record<string, string>;
      format: Format;
      feedUrl: string;
      routeId: string;
      /** Limit the number of items returned */
      limit?: number;
    },
  ): Promise<ExecuteResult> {
    const result = await this.executor.execute(route, {
      params: options.params,
      secrets: options.secrets,
      format: options.format,
      routeId: options.routeId,
    });

    // Apply limit if specified
    const items = options.limit ? result.items.slice(0, options.limit) : result.items;
    const limitedResult = { ...result, items };

    return this.transformer.format(limitedResult, options.format, { feedUrl: options.feedUrl });
  }
}
