import type { AnyRouteDefinition, Result } from "@anyfeed/platform";
import type { Jsonify } from "type-fest";
import type { Format } from "../transformer";
import { deserialize } from "./cache";
import { hashObject } from "./hash";

/**
 * Redis cache configuration for Executor
 */
export type RedisCacheConfig = {
  /** Bun Redis client instance */
  client: Bun.RedisClient;
  /** Cache TTL in seconds (default: 300) */
  ttl?: number;
  /** Cache key prefix (default: "anyfeed:") */
  keyPrefix?: string;
};

export type ExecutorOptions = {
  cache?: RedisCacheConfig;
};

export type ExecuteOptions = {
  params: Record<string, unknown>;
  secrets?: Record<string, string>;
  format: Format;
  routeId: string;
};

/**
 * Executor class for executing route handlers and generating Result
 */
export class Executor {
  private cache?: RedisCacheConfig;

  constructor(options?: ExecutorOptions) {
    this.cache = options?.cache;
  }

  /**
   * Execute route handler with optional caching
   */
  async execute(route: AnyRouteDefinition, options: ExecuteOptions): Promise<Result> {
    if (!this.cache) {
      return this._execute(route, options);
    }

    const cacheKey = this.generateCacheKey(options);

    // Try to get from cache
    const cached = await this.cache.client.get(cacheKey);
    if (cached) {
      return deserialize(JSON.parse(cached) as Jsonify<Result>);
    }

    // Execute and cache
    const result = await this._execute(route, options);
    const ttl = this.cache.ttl ?? 300;
    await this.cache.client.set(cacheKey, JSON.stringify(result), "EX", ttl);

    return result;
  }

  private generateCacheKey(options: { params: Record<string, unknown>; format: Format; routeId: string }): string {
    const prefix = this.cache?.keyPrefix ?? "anyfeed:";
    const paramsHash = hashObject(options.params);
    return `${prefix}${options.routeId}:${options.format}:${paramsHash}`;
  }

  private async _execute(
    route: AnyRouteDefinition,
    options: {
      params: Record<string, unknown>;
      secrets?: Record<string, string>;
    },
  ): Promise<Result> {
    return route.actions({
      params: options.params,
      secrets: options.secrets ?? {},
    });
  }
}
