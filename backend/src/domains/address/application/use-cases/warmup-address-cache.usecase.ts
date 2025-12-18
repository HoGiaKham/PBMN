import { Injectable, Inject } from "@nestjs/common";
import {
  AddressMappingRepositoryToken,
  ProvinceRepositoryToken,
  DistrictRepositoryToken,
  WardRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { IAddressMappingRepository } from "../../domain/repositories/address-mapping.repository.interface";
import { IProvinceRepository } from "../../domain/repositories/province.repository.interface";
import { IDistrictRepository } from "../../domain/repositories/district.repository.interface";
import { IWardRepository } from "../../domain/repositories/ward.repository.interface";
import { AddressCacheService } from "../../domain/services/address-cache.service";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import { AddressType } from "../../domain/entities/address-mapping.entity";
import { CacheService } from "src/infrastructure/cache/cache.service";

/**
 * Use case để warm up cache - load toàn bộ address data và mappings vào cache
 * Được gọi khi module khởi tạo để đảm bảo cache luôn được làm nóng
 */
@Injectable()
export class WarmupAddressCacheUseCase {
  private readonly prefix = "address";

  constructor(
    @Inject(ProvinceRepositoryToken)
    private readonly provinceRepository: IProvinceRepository,
    @Inject(DistrictRepositoryToken)
    private readonly districtRepository: IDistrictRepository,
    @Inject(WardRepositoryToken)
    private readonly wardRepository: IWardRepository,
    @Inject(AddressMappingRepositoryToken)
    private readonly addressMappingRepository: IAddressMappingRepository,
    private readonly addressCacheService: AddressCacheService,
    private readonly cacheService: CacheService,
  ) {}

  /**
   * Warm up toàn bộ cache: address data + mappings
   */
  async execute(): Promise<void> {
    await this.loadAddressData();
    await this.loadMappings();
  }

  /**
   * Load address data vào cache
   */
  private async loadAddressData(): Promise<void> {
    // Check provinces cache
    const provincesListKey = `${this.prefix}:provinces:list`;
    const provincesList = await this.cacheService.get(provincesListKey);
    if (!provincesList) {
      const provinces = await this.provinceRepository.findAll();
      await this.addressCacheService.setProvinces(provinces);
    }

    // Check districts cache
    const districtsMapKey = `${this.prefix}:districts:map`;
    const districtsMap = await this.cacheService.get(districtsMapKey);
    if (!districtsMap) {
      const districts = await this.districtRepository.findAll();
      await this.addressCacheService.setDistricts(districts);
    }

    // Check wards cache
    const wardsMapKey = `${this.prefix}:wards:map`;
    const wardsMap = await this.cacheService.get(wardsMapKey);
    if (!wardsMap) {
      const wards = await this.wardRepository.findAll();
      await this.addressCacheService.setWards(wards);
    }
  }

  /**
   * Load mappings cho tất cả providers vào cache
   */
  private async loadMappings(): Promise<void> {
    const providers = Object.values(IntegrationProvider);
    const addressTypes = [
      AddressType.PROVINCE,
      AddressType.DISTRICT,
      AddressType.WARD,
    ];

    for (const provider of providers) {
      if (provider === IntegrationProvider.MISA) continue;

      for (const addressType of addressTypes) {
        const typeKey = `${addressType}s`;
        const mappingKey = `${this.prefix}:mappings:${provider}:${typeKey}`;
        const existingMappings = await this.cacheService.get(mappingKey);

        if (!existingMappings) {
          const mappings =
            await this.addressMappingRepository.findByProvider(provider);
          const filteredMappings = mappings.filter(
            (m) => m.addressType === addressType,
          );

          if (filteredMappings.length > 0) {
            await this.addressCacheService.loadMappingsToCache(
              provider,
              addressType,
              filteredMappings,
            );
          }
        }
      }
    }
  }
}
