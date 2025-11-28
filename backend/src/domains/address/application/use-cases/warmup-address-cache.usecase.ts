import { Injectable, Inject } from "@nestjs/common";
import { AddressMappingRepositoryToken } from "src/shared/tokens/di.tokens";
import { IAddressMappingRepository } from "../../domain/repositories/address-mapping.repository.interface";
import { AddressCacheService } from "../../domain/services/address-cache.service";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import { AddressType } from "../../domain/entities/address-mapping.entity";

/**
 * Use case để warm up cache - load toàn bộ mappings vào cache
 * Hữu ích khi khởi động hệ thống hoặc khi cần refresh cache
 */
@Injectable()
export class WarmupAddressCacheUseCase {
  constructor(
    @Inject(AddressMappingRepositoryToken)
    private readonly addressMappingRepository: IAddressMappingRepository,
    private readonly addressCacheService: AddressCacheService,
  ) {}

  /**
   * Warm up cache cho một provider cụ thể
   */
  async execute(provider?: IntegrationProvider): Promise<void> {
    const providers = provider
      ? [provider]
      : Object.values(IntegrationProvider);
    const addressTypes = [
      AddressType.PROVINCE,
      AddressType.DISTRICT,
      AddressType.WARD,
    ];

    for (const p of providers) {
      for (const addressType of addressTypes) {
        // Lấy tất cả mappings từ database
        const mappings = await this.addressMappingRepository.findByProvider(p);
        const filteredMappings = mappings.filter((m) => m.addressType === addressType);

        if (filteredMappings.length > 0) {
          // Load vào cache
          await this.addressCacheService.loadMappingsToCache(p, addressType, filteredMappings);
        }
      }
    }
  }
}

