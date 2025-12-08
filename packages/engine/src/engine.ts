import type { AnyRouteDefinition, Result } from "@anyfeed/platform";
import type { Jsonify, JsonValue } from "type-fest";
import { deserialize } from "./cache";
import { convertToAtomFeed } from "./convert-atom";
import { convertToJsonfeed } from "./convert-jsonfeed";
import { hashObject } from "./hash";

export type Format = "atom" | "jsonfeed";

/**
 * Execute result types:
 * - type: "jsonfeed" -> jsonfeed format
 * - type: "atom" -> atom format
 */
export type ExecuteResult =
  | { type: "jsonfeed"; jsonfeed: JsonValue } // jsonfeed format
  | { type: "atom"; atom: string }; // atom format

/**
 * Redis cache configuration for Engine
 */
export type RedisCacheConfig = {
  /** Bun Redis client instance */
  client: Bun.RedisClient;
  /** Cache TTL in seconds (default: 300) */
  ttl?: number;
  /** Cache key prefix (default: "anyfeed:") */
  keyPrefix?: string;
};

export type EngineOptions = {
  cache?: RedisCacheConfig;
};

export class Engine {
  private cache?: RedisCacheConfig;

  constructor(options?: EngineOptions) {
    this.cache = options?.cache;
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
    const result = await this._executeWithCache(route, options);
    const extra = { feedUrl: options.feedUrl };

    if (options.format === "jsonfeed") {
      return { type: "jsonfeed", jsonfeed: convertToJsonfeed(result, extra) };
    }
    return { type: "atom", atom: convertToAtomFeed(result, extra) };
  }

  private async _executeWithCache(
    route: AnyRouteDefinition,
    options: {
      params: Record<string, unknown>;
      secrets?: Record<string, string>;
      format: Format;
      routeId: string;
    },
  ): Promise<Result> {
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
