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
    },
  ): Promise<ExecuteResult> {
    const result = await this.executor.execute(route, {
      params: options.params,
      secrets: options.secrets,
      format: options.format,
      routeId: options.routeId,
    });
    return this.transformer.format(result, options.format, { feedUrl: options.feedUrl });
  }
}
