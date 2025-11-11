import { Inject, Injectable, Logger } from "@nestjs/common";
import type RedisType from "ioredis";
import { Cluster } from "ioredis";
import { TTL_DEFAULT } from "src/shared/value-objects/cache.constants";
import { REDIS_CLIENT } from "src/shared/value-objects/redis.token";

type RedisClient = RedisType | Cluster;

interface CacheOptions {
  ttlSeconds?: number;
  tags?: string[];
}

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);
  private readonly prefix = "cache";
  private readonly tagPrefix = "cache_keys";

  constructor(@Inject(REDIS_CLIENT) private readonly redis: RedisClient) {}

  private k(key: string) {
    return `${this.prefix}:${key}`;
  }

  private tagSet(tag: string) {
    return `${this.tagPrefix}:${tag}`;
  }

  async get<T>(key: string): Promise<T | undefined> {
    const namespaced = this.k(key);
    try {
      const raw = await this.redis.get(namespaced);
      if (!raw) return undefined;
      return JSON.parse(raw) as T;
    } catch (err) {
      this.logger.warn(
        `Failed to get/parse key="${namespaced}": ${String(err)}`,
      );
      return undefined;
    }
  }

  async set<T>(key: string, value: T, opts: CacheOptions = {}) {
    const { ttlSeconds = TTL_DEFAULT, tags = [] } = opts;
    const namespaced = this.k(key);
    const multi = (this.redis as any).multi();

    multi.setex(namespaced, ttlSeconds, JSON.stringify(value));

    for (const tag of tags) {
      const setKey = this.tagSet(tag);
      multi.sadd(setKey, namespaced);
      // Refresh TTL cho set tag để giảm rác (best-effort)
      multi.expire(setKey, Math.max(ttlSeconds, 300));
    }

    try {
      await multi.exec();
    } catch (err) {
      this.logger.error(
        `Failed to set key="${namespaced}" with tags=[${tags.join(",")}]: ${String(err)}`,
      );
      throw err;
    }
  }

  async deleteKeysByTag(tag: string) {
    const setKey = this.tagSet(tag);
    try {
      // Với tập lớn, cân nhắc SSCAN theo lô
      const keys = await this.redis.smembers(setKey);
      if (!keys.length) {
        this.logger.debug(`No keys under tag '${tag}'`);
        return 0;
      }

      // Xóa theo chunk + UNLINK để không block
      const chunkSize = 500;
      for (let i = 0; i < keys.length; i += chunkSize) {
        const batch = keys.slice(i, i + chunkSize);
        // @ts-ignore ioredis hỗ trợ UNLINK
        await (this.redis as any).unlink(...batch);
      }

      await this.redis.del(setKey);
      this.logger.log(`Deleted ${keys.length} keys under tag '${tag}'`);
      return keys.length;
    } catch (err) {
      this.logger.error(
        `Failed to delete keys by tag='${tag}': ${String(err)}`,
      );
      throw err;
    }
  }

  // Tiện ích: get-or-set (read-through)
  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    opts: CacheOptions = {},
  ) {
    const cached = await this.get<T>(key);
    if (cached !== undefined) return cached;
    const value = await factory();
    await this.set(key, value, opts);
    return value;
  }

  // Tiện ích: xóa theo pattern (SCAN)
  async deleteByPattern(pattern: string) {
    let cursor = "0";
    const toDelete: string[] = [];
    do {
      const [next, keys] = await this.redis.scan(
        cursor,
        "MATCH",
        this.k(pattern),
        "COUNT",
        1000,
      );
      cursor = next;
      toDelete.push(...keys);
    } while (cursor !== "0");

    if (!toDelete.length) return 0;

    const chunkSize = 500;
    for (let i = 0; i < toDelete.length; i += chunkSize) {
      const batch = toDelete.slice(i, i + chunkSize);
      // @ts-ignore
      await (this.redis as any).unlink(...batch);
    }
    return toDelete.length;
  }
}
