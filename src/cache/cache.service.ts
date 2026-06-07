// src/cache/cache.service.ts
import { Injectable, Inject, Logger } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

// ─── TTL constants (seconds) ─────────────────────────────────────────────────
export const TTL = {
  PRODUCTS_LIST:    300,
  PRODUCT_DETAIL:   300,
  CATEGORIES_LIST:  300,
} as const;

// ─── Key factory ─────────────────────────────────────────────────────────────
export const CacheKey = {
  productsList: (query: string) => `products:list:${query}`,
  productDetail: (id: string)   => `products:detail:${id}`,
  categoriesList: (query: string) => `categories:list:${query}`,
};

@Injectable()
export class AppCacheService {
  private readonly logger = new Logger(AppCacheService.name);

  constructor(@Inject(CACHE_MANAGER) private readonly cache: Cache) {}

  // ─── Generic helpers ────────────────────────────────────────────────────
  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.cache.get<T>(key);
      if (value !== null && value !== undefined) {
        this.logger.debug(`Cache HIT: ${key}`);
        return value;
      }
      this.logger.debug(`Cache MISS: ${key}`);
      return null;
    } catch (err) {
      this.logger.warn(`Cache GET error for key "${key}": ${(err as Error).message}`);
      return null;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds = 300): Promise<void> {
    try {
      await this.cache.set(key, value, ttlSeconds * 1000); // cache-manager v5 uses ms
      this.logger.debug(`Cache SET: ${key} (ttl=${ttlSeconds}s)`);
    } catch (err) {
      this.logger.warn(`Cache SET error for key "${key}": ${(err as Error).message}`);
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.cache.del(key);
      this.logger.debug(`Cache DEL: ${key}`);
    } catch (err) {
      this.logger.warn(`Cache DEL error for key "${key}": ${(err as Error).message}`);
    }
  }

  // ─── Pattern-based invalidation (uses Redis SCAN via store) ─────────────
  async delByPattern(pattern: string): Promise<void> {
    try {
      // cache-manager-redis-store exposes the raw ioredis client
      const store = (this.cache as any).store;
      const client = store?.getClient?.() ?? store?.client;

      if (!client) {
        this.logger.warn('Redis client not available for pattern deletion');
        return;
      }

      let cursor = '0';
      const keys: string[] = [];

      do {
        const [nextCursor, found]: [string, string[]] = await client.scan(
          cursor,
          'MATCH',
          pattern,
          'COUNT',
          '100',
        );
        cursor = nextCursor;
        keys.push(...found);
      } while (cursor !== '0');

      if (keys.length > 0) {
        await client.del(...keys);
        this.logger.debug(`Cache DEL pattern "${pattern}": removed ${keys.length} key(s)`);
      }
    } catch (err) {
      this.logger.warn(`Cache DEL pattern error for "${pattern}": ${(err as Error).message}`);
    }
  }

  // ─── Domain-specific invalidators ──────────────────────────────────────

  /** Clears all products:list:* keys and an optional specific detail key */
  async invalidateProducts(productId?: string): Promise<void> {
    await this.delByPattern('products:list:*');
    if (productId) {
      await this.del(CacheKey.productDetail(productId));
    }
    this.logger.log(`Cache invalidated: products${productId ? ` (id=${productId})` : ' list'}`);
  }

  /** Clears all categories:list:* keys */
  async invalidateCategories(): Promise<void> {
    await this.delByPattern('categories:list:*');
    this.logger.log('Cache invalidated: categories list');
  }
}
