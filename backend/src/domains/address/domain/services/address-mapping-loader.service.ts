import { Injectable, Inject } from "@nestjs/common";
import { AddressMappingRepositoryToken } from "src/shared/tokens/di.tokens";
import { IAddressMappingRepository } from "../repositories/address-mapping.repository.interface";
import { AddressType, AddressMappingEntity } from "../entities/address-mapping.entity";
import { ProvinceEntity } from "../entities/province.entity";
import { DistrictEntity } from "../entities/district.entity";
import { WardEntity } from "../entities/ward.entity";

/**
 * Service để load mappings cho nhiều addresses cùng lúc (batch loading)
 */
@Injectable()
export class AddressMappingLoaderService {
  constructor(
    @Inject(AddressMappingRepositoryToken)
    private readonly addressMappingRepository: IAddressMappingRepository,
  ) {}

  /**
   * Load mappings cho provinces và gán vào entities
   */
  async loadMappingsForProvinces(provinces: ProvinceEntity[]): Promise<void> {
    if (provinces.length === 0) return;

    const provinceIds = provinces.map((p) => p.id);

    // Load tất cả mappings cho các provinces này trong 1 query (batch)
    const allMappings = await this.addressMappingRepository.findByInternalIdsAndType(
      AddressType.PROVINCE,
      provinceIds,
    );

    // Group mappings theo internalId
    const mappingsMap = new Map<string, AddressMappingEntity[]>();
    allMappings.forEach((mapping) => {
      if (!mappingsMap.has(mapping.internalId)) {
        mappingsMap.set(mapping.internalId, []);
      }
      mappingsMap.get(mapping.internalId)!.push(mapping);
    });

    // Gán mappings vào từng province
    provinces.forEach((province) => {
      (province as any).mappings = mappingsMap.get(province.id) || [];
    });
  }

  /**
   * Load mappings cho districts và gán vào entities
   */
  async loadMappingsForDistricts(districts: DistrictEntity[]): Promise<void> {
    if (districts.length === 0) return;

    const districtIds = districts.map((d) => d.id);

    // Load tất cả mappings cho các districts này trong 1 query (batch)
    const allMappings = await this.addressMappingRepository.findByInternalIdsAndType(
      AddressType.DISTRICT,
      districtIds,
    );

    // Group mappings theo internalId
    const mappingsMap = new Map<string, AddressMappingEntity[]>();
    allMappings.forEach((mapping) => {
      if (!mappingsMap.has(mapping.internalId)) {
        mappingsMap.set(mapping.internalId, []);
      }
      mappingsMap.get(mapping.internalId)!.push(mapping);
    });

    // Gán mappings vào từng district
    districts.forEach((district) => {
      (district as any).mappings = mappingsMap.get(district.id) || [];
    });
  }

  /**
   * Load mappings cho wards và gán vào entities
   */
  async loadMappingsForWards(wards: WardEntity[]): Promise<void> {
    if (wards.length === 0) return;

    const wardIds = wards.map((w) => w.id);

    // Load tất cả mappings cho các wards này trong 1 query (batch)
    const allMappings = await this.addressMappingRepository.findByInternalIdsAndType(
      AddressType.WARD,
      wardIds,
    );

    // Group mappings theo internalId
    const mappingsMap = new Map<string, AddressMappingEntity[]>();
    allMappings.forEach((mapping) => {
      if (!mappingsMap.has(mapping.internalId)) {
        mappingsMap.set(mapping.internalId, []);
      }
      mappingsMap.get(mapping.internalId)!.push(mapping);
    });

    // Gán mappings vào từng ward
    wards.forEach((ward) => {
      (ward as any).mappings = mappingsMap.get(ward.id) || [];
    });
  }
}

