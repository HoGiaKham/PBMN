import { Injectable, Inject, Logger } from "@nestjs/common";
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

/**
 * Use case để warm up cache - load toàn bộ address data và mappings vào cache
 * Được gọi khi module khởi tạo để đảm bảo cache luôn được làm nóng
 */
@Injectable()
export class WarmupAddressCacheUseCase {
  private readonly logger = new Logger(WarmupAddressCacheUseCase.name);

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
  ) {}

  /**
   * Warm up toàn bộ cache: address data + mappings
   */
  async execute(): Promise<void> {
    try {
      this.logger.log("Starting address cache warmup...");

      // Load address data (provinces, districts, wards)
      await this.loadAddressData();

      // Load mappings cho tất cả providers
      await this.loadMappings();

      this.logger.log("Address cache warmup completed successfully");
    } catch (err) {
      this.logger.error(`Failed to warmup address cache: ${String(err)}`, err);
      throw err;
    }
  }

  /**
   * Load address data vào cache
   */
  private async loadAddressData(): Promise<void> {
    this.logger.log("Loading address data into cache...");

    // Load provinces
    const provinces = await this.provinceRepository.findAll();
    await this.addressCacheService.setProvinces(provinces);
    this.logger.log(`Loaded ${provinces.length} provinces into cache`);

    // Load districts
    const districts = await this.districtRepository.findAll();
    await this.addressCacheService.setDistricts(districts);
    this.logger.log(`Loaded ${districts.length} districts into cache`);

    // Load wards
    const wards = await this.wardRepository.findAll();
    await this.addressCacheService.setWards(wards);
    this.logger.log(`Loaded ${wards.length} wards into cache`);
  }

  /**
   * Load mappings cho tất cả providers vào cache
   */
  private async loadMappings(): Promise<void> {
    this.logger.log("Loading address mappings into cache...");

    const providers = Object.values(IntegrationProvider);
    const addressTypes = [
      AddressType.PROVINCE,
      AddressType.DISTRICT,
      AddressType.WARD,
    ];

    for (const provider of providers) {
      // Chỉ load mappings cho shipping providers
      if (provider === IntegrationProvider.MISA) continue;

      for (const addressType of addressTypes) {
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
          this.logger.log(
            `Loaded ${filteredMappings.length} ${addressType} mappings for ${provider} into cache`,
          );
        }
      }
    }
  }
}
