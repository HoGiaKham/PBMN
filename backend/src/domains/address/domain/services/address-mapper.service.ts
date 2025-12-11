import { Injectable, Inject, NotFoundException } from "@nestjs/common";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import {
  AddressType,
  AddressMappingEntity,
} from "../entities/address-mapping.entity";
import { IAddressMappingRepository } from "../repositories/address-mapping.repository.interface";
import { AddressMappingRepositoryToken } from "src/shared/tokens/di.tokens";
import { IProvinceRepository } from "../repositories/province.repository.interface";
import { IDistrictRepository } from "../repositories/district.repository.interface";
import { IWardRepository } from "../repositories/ward.repository.interface";
import {
  ProvinceRepositoryToken,
  DistrictRepositoryToken,
  WardRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { AddressCacheService, MappingCacheData } from "./address-cache.service";

/**
 * Interface cho địa chỉ đã được map
 */
export interface MappedAddress {
  provinceId: string;
  districtId: string;
  wardId: string;
  provinceName?: string;
  districtName?: string;
  wardName?: string;
}

/**
 * Service để map địa chỉ giữa hệ thống nội bộ và các provider
 */
@Injectable()
export class AddressMapperService {
  constructor(
    @Inject(AddressMappingRepositoryToken)
    private readonly addressMappingRepository: IAddressMappingRepository,
    @Inject(ProvinceRepositoryToken)
    private readonly provinceRepository: IProvinceRepository,
    @Inject(DistrictRepositoryToken)
    private readonly districtRepository: IDistrictRepository,
    @Inject(WardRepositoryToken)
    private readonly wardRepository: IWardRepository,
    private readonly addressCacheService: AddressCacheService,
  ) {}

  /**
   * Map địa chỉ từ hệ thống nội bộ sang provider
   * @param provinceId ID tỉnh/thành phố trong hệ thống
   * @param districtId ID quận/huyện trong hệ thống
   * @param wardId ID phường/xã trong hệ thống
   * @param provider Provider cần map
   * @returns Địa chỉ đã được map theo format của provider
   */
  async mapToProvider(
    provinceId: string,
    districtId: string,
    wardId: string,
    provider: IntegrationProvider,
  ): Promise<MappedAddress> {
    // Try to get from cache first using new methods
    const [provinceMappings, districtMappings, wardMappings] =
      await Promise.all([
        this.addressCacheService.getProvinceMappings(provider),
        this.addressCacheService.getDistrictMappingsByProvince(provider),
        this.addressCacheService.getWardMappingsByDistrict(provider),
      ]);

    // Lookup from cache
    const provinceCache: MappingCacheData | null =
      provinceMappings[provinceId] || null;

    // Find district in nested structure
    let districtCache: MappingCacheData | null = null;
    for (const provinceMappingsObj of Object.values(districtMappings)) {
      if (provinceMappingsObj[districtId]) {
        districtCache = provinceMappingsObj[districtId];
        break;
      }
    }

    // Find ward in nested structure
    let wardCache: MappingCacheData | null = null;
    for (const districtMappingsObj of Object.values(wardMappings)) {
      if (districtMappingsObj[wardId]) {
        wardCache = districtMappingsObj[wardId];
        break;
      }
    }

    // If all found in cache, return immediately
    if (provinceCache && districtCache && wardCache) {
      return {
        provinceId: provinceCache.providerAddressId,
        districtId: districtCache.providerAddressId,
        wardId: wardCache.providerAddressId,
        provinceName: provinceCache.providerAddressName,
        districtName: districtCache.providerAddressName,
        wardName: wardCache.providerAddressName,
      };
    }

    // If cache miss, fetch from database
    const provinceMappingPromise = provinceCache
      ? Promise.resolve<AddressMappingEntity | null>(null)
      : this.addressMappingRepository.findByInternalId(
          AddressType.PROVINCE,
          provinceId,
          provider,
        );

    const districtMappingPromise = districtCache
      ? Promise.resolve<AddressMappingEntity | null>(null)
      : this.addressMappingRepository.findByInternalId(
          AddressType.DISTRICT,
          districtId,
          provider,
        );

    const wardMappingPromise = wardCache
      ? Promise.resolve<AddressMappingEntity | null>(null)
      : this.addressMappingRepository.findByInternalId(
          AddressType.WARD,
          wardId,
          provider,
        );

    const [provinceMapping, districtMapping, wardMapping] = await Promise.all([
      provinceMappingPromise,
      districtMappingPromise,
      wardMappingPromise,
    ]);

    // Check and throw errors
    const finalProvinceMapping = provinceCache || provinceMapping;
    const finalDistrictMapping = districtCache || districtMapping;
    const finalWardMapping = wardCache || wardMapping;

    if (!finalProvinceMapping) {
      throw new NotFoundException(
        `Province mapping not found for provinceId: ${provinceId} and provider: ${provider}`,
      );
    }
    if (!finalDistrictMapping) {
      throw new NotFoundException(
        `District mapping not found for districtId: ${districtId} and provider: ${provider}`,
      );
    }
    if (!finalWardMapping) {
      throw new NotFoundException(
        `Ward mapping not found for wardId: ${wardId} and provider: ${provider}`,
      );
    }

    // Update cache for any mappings that were fetched from database (metadata is NOT cached)
    if (provinceMapping) {
      await this.addressCacheService.setMapping(
        provider,
        AddressType.PROVINCE,
        provinceId,
        provinceMapping.providerAddressId,
        provinceMapping.providerAddressName,
      );
    }
    if (districtMapping) {
      await this.addressCacheService.setMapping(
        provider,
        AddressType.DISTRICT,
        districtId,
        districtMapping.providerAddressId,
        districtMapping.providerAddressName,
      );
    }
    if (wardMapping) {
      await this.addressCacheService.setMapping(
        provider,
        AddressType.WARD,
        wardId,
        wardMapping.providerAddressId,
        wardMapping.providerAddressName,
      );
    }

    return this.buildMappedAddress(
      finalProvinceMapping,
      finalDistrictMapping,
      finalWardMapping,
    );
  }

  /**
   * Helper để build MappedAddress từ cache hoặc entity
   */
  private buildMappedAddress(
    provinceMapping: MappingCacheData | AddressMappingEntity,
    districtMapping: MappingCacheData | AddressMappingEntity,
    wardMapping: MappingCacheData | AddressMappingEntity,
  ): MappedAddress {
    return {
      provinceId: provinceMapping.providerAddressId,
      districtId: districtMapping.providerAddressId,
      wardId: wardMapping.providerAddressId,
      provinceName: provinceMapping.providerAddressName,
      districtName: districtMapping.providerAddressName,
      wardName: wardMapping.providerAddressName,
    };
  }

  /**
   * Map địa chỉ từ provider về hệ thống nội bộ
   * @param providerAddressId ID địa chỉ trong hệ thống provider
   * @param addressType Loại địa chỉ (province, district, ward)
   * @param provider Provider
   * @returns ID địa chỉ trong hệ thống nội bộ
   */
  async mapFromProvider(
    providerAddressId: string,
    addressType: AddressType,
    provider: IntegrationProvider,
  ): Promise<string> {
    const mapping = await this.addressMappingRepository.findByProviderAddressId(
      provider,
      providerAddressId,
    );

    if (!mapping || mapping.addressType !== addressType) {
      throw new NotFoundException(
        `Address mapping not found for providerAddressId: ${providerAddressId}, type: ${addressType}, provider: ${provider}`,
      );
    }

    return mapping.internalId;
  }

  /**
   * Tạo hoặc cập nhật mapping cho địa chỉ
   * @param addressType Loại địa chỉ
   * @param internalId ID trong hệ thống nội bộ
   * @param provider Provider
   * @param providerAddressId ID trong hệ thống provider
   * @param providerAddressName Tên địa chỉ trong hệ thống provider (optional)
   * @param metadata Metadata bổ sung (optional, không được cache)
   */
  async createOrUpdateMapping(
    addressType: AddressType,
    internalId: string,
    provider: IntegrationProvider,
    providerAddressId: string,
    providerAddressName?: string,
    metadata?: Record<string, any>,
  ): Promise<AddressMappingEntity> {
    const existing = await this.addressMappingRepository.findByInternalId(
      addressType,
      internalId,
      provider,
    );

    let result: AddressMappingEntity;
    if (existing) {
      await this.addressMappingRepository.update(existing.id, {
        providerAddressId,
        providerAddressName,
        metadata,
      });
      result = (await this.addressMappingRepository.findById(existing.id))!;
    } else {
      result = await this.addressMappingRepository.create({
        addressType,
        internalId,
        provider,
        providerAddressId,
        providerAddressName,
        metadata,
      });
    }

    // Update cache after create/update (metadata is NOT cached)
    await this.addressCacheService.setMapping(
      provider,
      addressType,
      internalId,
      providerAddressId,
      providerAddressName,
    );

    return result;
  }

  /**
   * Lấy thông tin địa chỉ đầy đủ (bao gồm cả mapping) từ ID nội bộ
   */
  async getFullAddressInfo(
    provinceId: string,
    districtId: string,
    wardId: string,
  ): Promise<{
    province: { id: string; name: string; code: string | null };
    district: { id: string; name: string; code: string | null };
    ward: { id: string; name: string; code: string | null };
    mappings: Record<IntegrationProvider, MappedAddress | null>;
  }> {
    const province = await this.provinceRepository.findById(provinceId);
    const district = await this.districtRepository.findById(districtId);
    const ward = await this.wardRepository.findById(wardId);

    if (!province || !district || !ward) {
      throw new NotFoundException("Address not found");
    }

    // Lấy tất cả mappings cho địa chỉ này
    const provinceMappings =
      await this.addressMappingRepository.findByInternalIdAndType(
        AddressType.PROVINCE,
        provinceId,
      );
    const districtMappings =
      await this.addressMappingRepository.findByInternalIdAndType(
        AddressType.DISTRICT,
        districtId,
      );
    const wardMappings =
      await this.addressMappingRepository.findByInternalIdAndType(
        AddressType.WARD,
        wardId,
      );

    // Tổng hợp mappings theo provider
    const mappings: Record<IntegrationProvider, MappedAddress | null> =
      {} as any;
    const providers = Object.values(IntegrationProvider);

    for (const provider of providers) {
      const provinceMapping = provinceMappings.find(
        (m) => m.provider === provider,
      );
      const districtMapping = districtMappings.find(
        (m) => m.provider === provider,
      );
      const wardMapping = wardMappings.find((m) => m.provider === provider);

      if (provinceMapping && districtMapping && wardMapping) {
        mappings[provider] = {
          provinceId: provinceMapping.providerAddressId,
          districtId: districtMapping.providerAddressId,
          wardId: wardMapping.providerAddressId,
          provinceName: provinceMapping.providerAddressName,
          districtName: districtMapping.providerAddressName,
          wardName: wardMapping.providerAddressName,
        };
      } else {
        mappings[provider] = null;
      }
    }

    return {
      province: {
        id: province.id,
        name: province.name,
        code: province.code,
      },
      district: {
        id: district.id,
        name: district.name,
        code: district.code,
      },
      ward: {
        id: ward.id,
        name: ward.name,
        code: ward.code,
      },
      mappings,
    };
  }
}
