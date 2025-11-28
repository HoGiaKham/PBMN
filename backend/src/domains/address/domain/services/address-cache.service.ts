import { Injectable, Inject, Logger } from "@nestjs/common";
import type RedisType from "ioredis";
import { Cluster } from "ioredis";
import { REDIS_CACHE } from "src/shared/tokens/di.tokens";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import { AddressType, AddressMappingEntity } from "../entities/address-mapping.entity";

type RedisClient = RedisType | Cluster;

/**
 * Cache structure:
 * - Hash key: address:mapping:{provider}:{addressType}
 *   - Field: {internalId}
 *   - Value: JSON string của {providerAddressId, providerAddressName, metadata}
 * 
 * Ví dụ:
 * - address:mapping:ghn:province -> { "uuid-1": "{\"id\":\"123\",\"name\":\"HCM\"}" }
 * - address:mapping:ghn:district -> { "uuid-2": "{\"id\":\"456\",\"name\":\"Q1\"}" }
 */
@Injectable()
export class AddressCacheService {
  private readonly logger = new Logger(AddressCacheService.name);
  private readonly prefix = "address:mapping";

  constructor(@Inject(REDIS_CACHE) private readonly redis: RedisClient) {}

  /**
   * Lấy cache key cho provider và address type
   */
  private getHashKey(provider: IntegrationProvider, addressType: AddressType): string {
    return `${this.prefix}:${provider}:${addressType}`;
  }

  /**
   * Lấy mapping từ cache (O(1) với Redis Hash)
   */
  async getMapping(
    provider: IntegrationProvider,
    addressType: AddressType,
    internalId: string,
  ): Promise<{ providerAddressId: string; providerAddressName?: string; metadata?: Record<string, any> } | null> {
    try {
      const hashKey = this.getHashKey(provider, addressType);
      const value = await this.redis.hget(hashKey, internalId);
      
      if (!value) {
        return null;
      }

      return JSON.parse(value);
    } catch (err) {
      this.logger.error(
        `Failed to get mapping from cache: provider=${provider}, type=${addressType}, internalId=${internalId}`,
        err,
      );
      return null;
    }
  }

  /**
   * Lưu mapping vào cache
   */
  async setMapping(
    provider: IntegrationProvider,
    addressType: AddressType,
    internalId: string,
    providerAddressId: string,
    providerAddressName?: string,
    metadata?: Record<string, any>,
  ): Promise<void> {
    try {
      const hashKey = this.getHashKey(provider, addressType);
      const value = JSON.stringify({
        providerAddressId,
        providerAddressName,
        metadata,
      });

      // Sử dụng HSET để set field trong hash
      await this.redis.hset(hashKey, internalId, value);
      
      // Set TTL cho toàn bộ hash (1 năm vì dữ liệu ít thay đổi)
      await this.redis.expire(hashKey, 86400 * 365);
    } catch (err) {
      this.logger.error(
        `Failed to set mapping to cache: provider=${provider}, type=${addressType}, internalId=${internalId}`,
        err,
      );
      // Không throw error, chỉ log để không ảnh hưởng đến flow chính
    }
  }

  /**
   * Lưu nhiều mappings cùng lúc (batch operation)
   */
  async setMappings(
    provider: IntegrationProvider,
    addressType: AddressType,
    mappings: Array<{
      internalId: string;
      providerAddressId: string;
      providerAddressName?: string;
      metadata?: Record<string, any>;
    }>,
  ): Promise<void> {
    if (mappings.length === 0) return;

    try {
      const hashKey = this.getHashKey(provider, addressType);
      const pipeline = this.redis.pipeline();

      for (const mapping of mappings) {
        const value = JSON.stringify({
          providerAddressId: mapping.providerAddressId,
          providerAddressName: mapping.providerAddressName,
          metadata: mapping.metadata,
        });
        pipeline.hset(hashKey, mapping.internalId, value);
      }

      // Set TTL cho toàn bộ hash
      pipeline.expire(hashKey, 86400 * 365);
      await pipeline.exec();
    } catch (err) {
      this.logger.error(
        `Failed to set batch mappings to cache: provider=${provider}, type=${addressType}`,
        err,
      );
    }
  }

  /**
   * Xóa mapping khỏi cache
   */
  async deleteMapping(
    provider: IntegrationProvider,
    addressType: AddressType,
    internalId: string,
  ): Promise<void> {
    try {
      const hashKey = this.getHashKey(provider, addressType);
      await this.redis.hdel(hashKey, internalId);
    } catch (err) {
      this.logger.error(
        `Failed to delete mapping from cache: provider=${provider}, type=${addressType}, internalId=${internalId}`,
        err,
      );
    }
  }

  /**
   * Xóa toàn bộ cache của một provider và address type
   */
  async clearProviderCache(
    provider: IntegrationProvider,
    addressType?: AddressType,
  ): Promise<void> {
    try {
      if (addressType) {
        // Xóa cache của một address type cụ thể
        const hashKey = this.getHashKey(provider, addressType);
        await this.redis.del(hashKey);
      } else {
        // Xóa cache của tất cả address types của provider
        const pattern = `${this.prefix}:${provider}:*`;
        let cursor = "0";
        const keysToDelete: string[] = [];

        do {
          const [next, keys] = await this.redis.scan(
            cursor,
            "MATCH",
            pattern,
            "COUNT",
            1000,
          );
          cursor = next;
          keysToDelete.push(...keys);
        } while (cursor !== "0");

        if (keysToDelete.length > 0) {
          await this.redis.unlink(...keysToDelete);
        }
      }
    } catch (err) {
      this.logger.error(
        `Failed to clear provider cache: provider=${provider}, type=${addressType || "all"}`,
        err,
      );
    }
  }

  /**
   * Load toàn bộ mappings của một provider và address type vào cache từ database
   * Sử dụng khi cache miss hoặc khi cần refresh cache
   */
  async loadMappingsToCache(
    provider: IntegrationProvider,
    addressType: AddressType,
    mappings: AddressMappingEntity[],
  ): Promise<void> {
    if (mappings.length === 0) return;

    const cacheData = mappings.map((m) => ({
      internalId: m.internalId,
      providerAddressId: m.providerAddressId,
      providerAddressName: m.providerAddressName,
      metadata: m.metadata,
    }));

    await this.setMappings(provider, addressType, cacheData);
  }
}

