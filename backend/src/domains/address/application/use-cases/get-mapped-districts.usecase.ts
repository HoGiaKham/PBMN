import { Injectable } from "@nestjs/common";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import {
  AddressCacheService,
  MappingCacheData,
} from "../../domain/services/address-cache.service";

/**
 * Get all mapped districts for a provider and province from cache
 * Returns: Record<internalId, MappingCacheData>
 * Note: metadata is NOT included in cache
 * Optimized with O(1) nested structure lookup
 */
@Injectable()
export class GetMappedDistrictsUseCase {
  constructor(private readonly cacheService: AddressCacheService) {}

  async execute(
    provider: IntegrationProvider,
    provinceId: string,
  ): Promise<Record<string, MappingCacheData>> {
    // Lấy tất cả districts của province từ cache (core system)
    const coreDistricts =
      await this.cacheService.getDistrictsByProvinceIdAsMap(provinceId);

    // Lấy mappings từ cache với nested structure (O(1) lookup)
    const mappings = await this.cacheService.getDistrictMappingsForProvince(
      provider,
      provinceId,
    );

    // Filter chỉ lấy mappings của districts thuộc province và tồn tại trong core system
    const result: Record<string, MappingCacheData> = {};

    for (const [internalId, mapping] of Object.entries(mappings)) {
      if (coreDistricts[internalId]) {
        result[internalId] = mapping;
      }
    }

    return result;
  }
}
