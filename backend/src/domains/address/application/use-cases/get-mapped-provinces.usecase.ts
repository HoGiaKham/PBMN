import { Injectable } from "@nestjs/common";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import {
  AddressCacheService,
  MappingCacheData,
} from "../../domain/services/address-cache.service";

/**
 * Get all mapped provinces for a provider from cache
 * Returns: Record<internalId, MappingCacheData>
 * Note: metadata is NOT included in cache
 */
@Injectable()
export class GetMappedProvincesUseCase {
  constructor(private readonly cacheService: AddressCacheService) {}

  async execute(
    provider: IntegrationProvider,
  ): Promise<Record<string, MappingCacheData>> {
    // Lấy tất cả provinces từ cache (core system)
    const coreProvinces = await this.cacheService.getProvincesMap();

    // Lấy mappings từ cache (optimized with flat structure)
    const mappings = await this.cacheService.getProvinceMappings(provider);

    // Filter chỉ lấy mappings của provinces tồn tại trong core system
    const result: Record<string, MappingCacheData> = {};

    for (const [internalId, mapping] of Object.entries(mappings)) {
      if (coreProvinces[internalId]) {
        result[internalId] = mapping;
      }
    }

    return result;
  }
}
