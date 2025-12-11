import { Injectable } from "@nestjs/common";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import {
  AddressCacheService,
  MappingCacheData,
} from "../../domain/services/address-cache.service";

/**
 * Get all mapped wards for a provider and district from cache
 * Returns: Record<internalId, MappingCacheData>
 * Note: metadata is NOT included in cache
 * Optimized with O(1) nested structure lookup
 */
@Injectable()
export class GetMappedWardsUseCase {
  constructor(private readonly cacheService: AddressCacheService) {}

  async execute(
    provider: IntegrationProvider,
    districtId: string,
  ): Promise<Record<string, MappingCacheData>> {
    // Lấy tất cả wards của district từ cache (core system)
    const coreWards =
      await this.cacheService.getWardsByDistrictIdAsMap(districtId);

    // Lấy mappings từ cache với nested structure (O(1) lookup)
    const mappings = await this.cacheService.getWardMappingsForDistrict(
      provider,
      districtId,
    );

    // Filter chỉ lấy mappings của wards thuộc district và tồn tại trong core system
    const result: Record<string, MappingCacheData> = {};

    for (const [internalId, mapping] of Object.entries(mappings)) {
      if (coreWards[internalId]) {
        result[internalId] = mapping;
      }
    }

    return result;
  }
}
