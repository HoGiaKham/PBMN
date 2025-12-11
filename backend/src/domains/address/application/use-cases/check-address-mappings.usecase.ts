import { Injectable } from "@nestjs/common";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import {
  AddressCacheService,
  MappingCacheData,
} from "../../domain/services/address-cache.service";
import { CheckAddressMappingsDto } from "../dto/check-address-mappings.dto";

export interface ProviderMappingResult {
  provider: IntegrationProvider;
  hasMapping: boolean;
  province?: MappingCacheData;
  district?: MappingCacheData;
  ward?: MappingCacheData;
}

/**
 * Use case để kiểm tra mappings cho nhiều providers cùng lúc
 * Trả về map: key là provider, value là các mappings tìm được
 */
@Injectable()
export class CheckAddressMappingsUseCase {
  constructor(private readonly cacheService: AddressCacheService) {}

  async execute(
    dto: CheckAddressMappingsDto,
  ): Promise<Record<string, ProviderMappingResult>> {
    const { provinceId, districtId, wardId, providers } = dto;

    const result: Record<string, ProviderMappingResult> = {};

    // Kiểm tra mappings cho từng provider
    for (const provider of providers) {
      // Lấy province mapping
      const provinceMappings =
        await this.cacheService.getProvinceMappings(provider);
      const provinceMapping = provinceMappings[provinceId];

      // Lấy district mapping
      const districtMappings =
        await this.cacheService.getDistrictMappingsForProvince(
          provider,
          provinceId,
        );
      const districtMapping = districtMappings[districtId];

      // Lấy ward mapping
      const wardMappings = await this.cacheService.getWardMappingsForDistrict(
        provider,
        districtId,
      );
      const wardMapping = wardMappings[wardId];

      // Có mapping nếu có đủ cả 3 (province, district, ward)
      const hasMapping = !!(provinceMapping && districtMapping && wardMapping);

      result[provider] = {
        provider,
        hasMapping,
        province: provinceMapping,
        district: districtMapping,
        ward: wardMapping,
      };
    }

    return result;
  }
}
