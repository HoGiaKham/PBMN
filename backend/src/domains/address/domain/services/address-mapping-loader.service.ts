import { Injectable, Inject } from "@nestjs/common";
import { AddressMappingRepositoryToken } from "src/shared/tokens/di.tokens";
import { IAddressMappingRepository } from "../repositories/address-mapping.repository.interface";
import { AddressCacheService, MappingCacheData } from "./address-cache.service";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import {
  AddressType,
  AddressMappingEntity,
} from "../entities/address-mapping.entity";
import { ProvinceEntity } from "../entities/province.entity";
import { DistrictEntity } from "../entities/district.entity";
import { WardEntity } from "../entities/ward.entity";

/**
 * Service để load mappings cho nhiều addresses cùng lúc (batch loading)
 * Tối ưu hóa cho UI rendering với nested structure
 */
@Injectable()
export class AddressMappingLoaderService {
  constructor(
    @Inject(AddressMappingRepositoryToken)
    private readonly addressMappingRepository: IAddressMappingRepository,
    private readonly cacheService: AddressCacheService,
  ) {}

  // ==================== LOAD MAPPINGS CHO ENTITIES (FROM DATABASE) ====================

  /**
   * Load mappings cho provinces và gán vào entities
   */
  async loadMappingsForProvinces(provinces: ProvinceEntity[]): Promise<void> {
    if (provinces.length === 0) return;

    const provinceIds = provinces.map((p) => p.id);
    const allMappings =
      await this.addressMappingRepository.findByInternalIdsAndType(
        AddressType.PROVINCE,
        provinceIds,
      );

    const mappingsMap = this.groupMappingsByInternalId(allMappings);
    this.assignMappingsToEntities(provinces, mappingsMap);
  }

  /**
   * Load mappings cho districts và gán vào entities
   */
  async loadMappingsForDistricts(districts: DistrictEntity[]): Promise<void> {
    if (districts.length === 0) return;

    const districtIds = districts.map((d) => d.id);
    const allMappings =
      await this.addressMappingRepository.findByInternalIdsAndType(
        AddressType.DISTRICT,
        districtIds,
      );

    const mappingsMap = this.groupMappingsByInternalId(allMappings);
    this.assignMappingsToEntities(districts, mappingsMap);
  }

  /**
   * Load mappings cho wards và gán vào entities
   */
  async loadMappingsForWards(wards: WardEntity[]): Promise<void> {
    if (wards.length === 0) return;

    const wardIds = wards.map((w) => w.id);
    const allMappings =
      await this.addressMappingRepository.findByInternalIdsAndType(
        AddressType.WARD,
        wardIds,
      );

    const mappingsMap = this.groupMappingsByInternalId(allMappings);
    this.assignMappingsToEntities(wards, mappingsMap);
  }

  // ==================== LOAD PROVINCES MAPPINGS (FROM CACHE) ====================

  /**
   * Load province mappings list từ cache (for rendering dropdown)
   * Returns: MappingCacheData[] - ready to render
   */
  async loadProvinceMappingsList(
    provider: IntegrationProvider,
  ): Promise<MappingCacheData[]> {
    const mappingsMap = await this.cacheService.getProvinceMappings(provider);
    return Object.values(mappingsMap);
  }

  /**
   * Load province mappings map từ cache (for lookup by internalId)
   * Returns: Record<internalId, MappingCacheData>
   */
  async loadProvinceMappingsMap(
    provider: IntegrationProvider,
  ): Promise<Record<string, MappingCacheData>> {
    return await this.cacheService.getProvinceMappings(provider);
  }

  // ==================== LOAD DISTRICTS MAPPINGS (FROM CACHE - NESTED BY PROVINCE) ====================

  /**
   * Load district mappings list for a specific province (for rendering dropdown)
   * Returns: MappingCacheData[] - ready to render when user selects a province
   */
  async loadDistrictMappingsListForProvince(
    provider: IntegrationProvider,
    provinceId: string,
  ): Promise<MappingCacheData[]> {
    const mappingsMap = await this.cacheService.getDistrictMappingsForProvince(
      provider,
      provinceId,
    );
    return Object.values(mappingsMap);
  }

  /**
   * Load district mappings grouped by province (for prefetching)
   * Returns: Record<provinceId, MappingCacheData[]>
   */
  async loadDistrictMappingsByProvinces(
    provider: IntegrationProvider,
    provinceIds?: string[],
  ): Promise<Record<string, MappingCacheData[]>> {
    const nested =
      await this.cacheService.getDistrictMappingsByProvince(provider);
    const result: Record<string, MappingCacheData[]> = {};

    // If provinceIds specified, filter; otherwise return all
    const targetProvinceIds = provinceIds || Object.keys(nested);

    targetProvinceIds.forEach((provinceId) => {
      const mappingsMap = nested[provinceId] || {};
      result[provinceId] = Object.values(mappingsMap);
    });

    return result;
  }

  // ==================== LOAD WARDS MAPPINGS (FROM CACHE - NESTED BY DISTRICT) ====================

  /**
   * Load ward mappings list for a specific district (for rendering dropdown)
   * Returns: MappingCacheData[] - ready to render when user selects a district
   */
  async loadWardMappingsListForDistrict(
    provider: IntegrationProvider,
    districtId: string,
  ): Promise<MappingCacheData[]> {
    const mappingsMap = await this.cacheService.getWardMappingsForDistrict(
      provider,
      districtId,
    );
    return Object.values(mappingsMap);
  }

  /**
   * Load ward mappings grouped by district (for prefetching)
   * Returns: Record<districtId, MappingCacheData[]>
   */
  async loadWardMappingsByDistricts(
    provider: IntegrationProvider,
    districtIds?: string[],
  ): Promise<Record<string, MappingCacheData[]>> {
    const nested = await this.cacheService.getWardMappingsByDistrict(provider);
    const result: Record<string, MappingCacheData[]> = {};

    // If districtIds specified, filter; otherwise return all
    const targetDistrictIds = districtIds || Object.keys(nested);

    targetDistrictIds.forEach((districtId) => {
      const mappingsMap = nested[districtId] || {};
      result[districtId] = Object.values(mappingsMap);
    });

    return result;
  }

  // ==================== HELPER METHODS ====================

  /**
   * Group mappings theo internalId
   */
  private groupMappingsByInternalId(
    mappings: AddressMappingEntity[],
  ): Map<string, AddressMappingEntity[]> {
    const map = new Map<string, AddressMappingEntity[]>();
    mappings.forEach((mapping) => {
      if (!map.has(mapping.internalId)) {
        map.set(mapping.internalId, []);
      }
      map.get(mapping.internalId)!.push(mapping);
    });
    return map;
  }

  /**
   * Assign mappings vào entities (generic để dùng chung)
   */
  private assignMappingsToEntities<T extends { id: string }>(
    entities: T[],
    mappingsMap: Map<string, AddressMappingEntity[]>,
  ): void {
    entities.forEach((entity) => {
      (entity as any).mappings = mappingsMap.get(entity.id) || [];
    });
  }
}
