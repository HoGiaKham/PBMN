import { Injectable, Logger } from "@nestjs/common";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import {
  AddressType,
  AddressMappingEntity,
} from "../entities/address-mapping.entity";
import { ProvinceEntity } from "../entities/province.entity";
import { DistrictEntity } from "../entities/district.entity";
import { WardEntity } from "../entities/ward.entity";

/**
 * Mapping data interface (metadata is NOT cached)
 */
export interface MappingCacheData {
  internalId: string;
  providerAddressId: string;
  providerAddressName?: string;
  addressType: AddressType;
  provider: IntegrationProvider;
}

/**
 * Unified Cache Service cho Address Data và Mappings
 *
 * Cache Structure (using CacheService):
 *
 * 1. Address Data:
 *    - address:provinces:list -> ProvinceEntity[] (danh sách render UI)
 *    - address:districts:by-province -> Record<provinceId, DistrictEntity[]>
 *    - address:wards:by-district -> Record<districtId, WardEntity[]>
 *
 * 2. Address Mappings (by provider) - Nested structure for easy UI rendering:
 *    - address:mappings:{provider}:provinces
 *      -> Record<internalId, MappingData>
 *
 *    - address:mappings:{provider}:districts
 *      -> Record<provinceId, Record<districtInternalId, MappingData>>
 *
 *    - address:mappings:{provider}:wards
 *      -> Record<districtId, Record<wardInternalId, MappingData>>
 *
 *    MappingData: { internalId, providerAddressId, providerAddressName, addressType, provider }
 *    Note: metadata is NOT cached
 */
@Injectable()
export class AddressCacheService {
  private readonly logger = new Logger(AddressCacheService.name);
  private readonly prefix = "address";
  private readonly TTL_ONE_YEAR = 86400 * 365; // 1 năm

  constructor(private readonly cacheService: CacheService) {}

  // ==================== PROVINCES CACHE ====================

  /**
   * Lấy danh sách provinces (Array) - để render giao diện
   */
  async getProvincesList(): Promise<ProvinceEntity[]> {
    try {
      const key = `${this.prefix}:provinces:list`;
      const provinces = await this.cacheService.get<ProvinceEntity[]>(key);
      return provinces || [];
    } catch (err) {
      this.logger.error(
        `Failed to get provinces list from cache: ${String(err)}`,
      );
      return [];
    }
  }

  /**
   * Lấy provinces map (Record) - để lookup O(1)
   */
  async getProvincesMap(): Promise<Record<string, ProvinceEntity>> {
    try {
      const key = `${this.prefix}:provinces:map`;
      const provinces =
        await this.cacheService.get<Record<string, ProvinceEntity>>(key);
      return provinces || {};
    } catch (err) {
      this.logger.error(
        `Failed to get provinces map from cache: ${String(err)}`,
      );
      return {};
    }
  }

  /**
   * Lấy một province từ cache (O(1) lookup)
   */
  async getProvince(id: string): Promise<ProvinceEntity | null> {
    try {
      const provincesMap = await this.getProvincesMap();
      return provincesMap[id] || null;
    } catch (err) {
      this.logger.error(
        `Failed to get province ${id} from cache: ${String(err)}`,
      );
      return null;
    }
  }

  /**
   * Lưu toàn bộ provinces vào cache (cả list và map)
   */
  async setProvinces(provinces: ProvinceEntity[]): Promise<void> {
    try {
      // Cache list
      const listKey = `${this.prefix}:provinces:list`;
      await this.cacheService.set(listKey, provinces, {
        ttlSeconds: this.TTL_ONE_YEAR,
        tags: [`${this.prefix}:provinces`],
      });

      // Cache map
      const mapKey = `${this.prefix}:provinces:map`;
      const provincesMap: Record<string, ProvinceEntity> = {};
      provinces.forEach((p) => {
        provincesMap[p.id] = p;
      });
      await this.cacheService.set(mapKey, provincesMap, {
        ttlSeconds: this.TTL_ONE_YEAR,
        tags: [`${this.prefix}:provinces`],
      });
    } catch (err) {
      this.logger.error(`Failed to set provinces to cache: ${String(err)}`);
    }
  }

  // ==================== DISTRICTS CACHE ====================

  /**
   * Lấy districts map (Record) - để lookup O(1)
   */
  async getDistrictsMap(): Promise<Record<string, DistrictEntity>> {
    try {
      const key = `${this.prefix}:districts:map`;
      const districts =
        await this.cacheService.get<Record<string, DistrictEntity>>(key);
      return districts || {};
    } catch (err) {
      this.logger.error(
        `Failed to get districts map from cache: ${String(err)}`,
      );
      return {};
    }
  }

  /**
   * Lấy một district từ cache (O(1) lookup)
   */
  async getDistrict(id: string): Promise<DistrictEntity | null> {
    try {
      const districtsMap = await this.getDistrictsMap();
      return districtsMap[id] || null;
    } catch (err) {
      this.logger.error(
        `Failed to get district ${id} from cache: ${String(err)}`,
      );
      return null;
    }
  }

  /**
   * Lấy districts grouped by province - để render giao diện
   */
  async getDistrictsByProvince(): Promise<Record<string, DistrictEntity[]>> {
    try {
      const key = `${this.prefix}:districts:by-province`;
      const grouped =
        await this.cacheService.get<Record<string, DistrictEntity[]>>(key);
      return grouped || {};
    } catch (err) {
      this.logger.error(
        `Failed to get districts by province from cache: ${String(err)}`,
      );
      return {};
    }
  }

  /**
   * Lấy districts của một province cụ thể (O(1) lookup) - Returns array
   */
  async getDistrictsByProvinceId(
    provinceId: string,
  ): Promise<DistrictEntity[]> {
    try {
      const grouped = await this.getDistrictsByProvince();
      return grouped[provinceId] || [];
    } catch (err) {
      this.logger.error(
        `Failed to get districts for provinceId ${provinceId} from cache: ${String(err)}`,
      );
      return [];
    }
  }

  /**
   * Lấy districts của một province cụ thể (O(1) lookup) - Returns Record (backward compatible)
   */
  async getDistrictsByProvinceIdAsMap(
    provinceId: string,
  ): Promise<Record<string, DistrictEntity>> {
    try {
      const districts = await this.getDistrictsByProvinceId(provinceId);
      const result: Record<string, DistrictEntity> = {};
      districts.forEach((d) => {
        result[d.id] = d;
      });
      return result;
    } catch (err) {
      this.logger.error(
        `Failed to get districts map for provinceId ${provinceId} from cache: ${String(err)}`,
      );
      return {};
    }
  }

  /**
   * Lưu toàn bộ districts vào cache (cả map và grouped)
   */
  async setDistricts(districts: DistrictEntity[]): Promise<void> {
    try {
      // Cache map
      const mapKey = `${this.prefix}:districts:map`;
      const districtsMap: Record<string, DistrictEntity> = {};
      districts.forEach((d) => {
        districtsMap[d.id] = d;
      });
      await this.cacheService.set(mapKey, districtsMap, {
        ttlSeconds: this.TTL_ONE_YEAR,
        tags: [`${this.prefix}:districts`],
      });

      // Cache grouped by province
      const groupedKey = `${this.prefix}:districts:by-province`;
      const grouped: Record<string, DistrictEntity[]> = {};
      districts.forEach((d) => {
        if (d.provinceId) {
          if (!grouped[d.provinceId]) {
            grouped[d.provinceId] = [];
          }
          grouped[d.provinceId].push(d);
        }
      });
      await this.cacheService.set(groupedKey, grouped, {
        ttlSeconds: this.TTL_ONE_YEAR,
        tags: [`${this.prefix}:districts`],
      });
    } catch (err) {
      this.logger.error(`Failed to set districts to cache: ${String(err)}`);
    }
  }

  // ==================== WARDS CACHE ====================

  /**
   * Lấy wards map (Record) - để lookup O(1)
   */
  async getWardsMap(): Promise<Record<string, WardEntity>> {
    try {
      const key = `${this.prefix}:wards:map`;
      const wards =
        await this.cacheService.get<Record<string, WardEntity>>(key);
      return wards || {};
    } catch (err) {
      this.logger.error(`Failed to get wards map from cache: ${String(err)}`);
      return {};
    }
  }

  /**
   * Lấy một ward từ cache (O(1) lookup)
   */
  async getWard(id: string): Promise<WardEntity | null> {
    try {
      const wardsMap = await this.getWardsMap();
      return wardsMap[id] || null;
    } catch (err) {
      this.logger.error(`Failed to get ward ${id} from cache: ${String(err)}`);
      return null;
    }
  }

  /**
   * Lấy wards grouped by district - để render giao diện
   */
  async getWardsByDistrict(): Promise<Record<string, WardEntity[]>> {
    try {
      const key = `${this.prefix}:wards:by-district`;
      const grouped =
        await this.cacheService.get<Record<string, WardEntity[]>>(key);
      return grouped || {};
    } catch (err) {
      this.logger.error(
        `Failed to get wards by district from cache: ${String(err)}`,
      );
      return {};
    }
  }

  /**
   * Lấy wards của một district cụ thể (O(1) lookup) - Returns array
   */
  async getWardsByDistrictId(districtId: string): Promise<WardEntity[]> {
    try {
      const grouped = await this.getWardsByDistrict();
      return grouped[districtId] || [];
    } catch (err) {
      this.logger.error(
        `Failed to get wards for districtId ${districtId} from cache: ${String(err)}`,
      );
      return [];
    }
  }

  /**
   * Lấy wards của một district cụ thể (O(1) lookup) - Returns Record (backward compatible)
   */
  async getWardsByDistrictIdAsMap(
    districtId: string,
  ): Promise<Record<string, WardEntity>> {
    try {
      const wards = await this.getWardsByDistrictId(districtId);
      const result: Record<string, WardEntity> = {};
      wards.forEach((w) => {
        result[w.id] = w;
      });
      return result;
    } catch (err) {
      this.logger.error(
        `Failed to get wards map for districtId ${districtId} from cache: ${String(err)}`,
      );
      return {};
    }
  }

  /**
   * Lưu toàn bộ wards vào cache (cả map và grouped)
   */
  async setWards(wards: WardEntity[]): Promise<void> {
    try {
      // Cache map
      const mapKey = `${this.prefix}:wards:map`;
      const wardsMap: Record<string, WardEntity> = {};
      wards.forEach((w) => {
        wardsMap[w.id] = w;
      });
      await this.cacheService.set(mapKey, wardsMap, {
        ttlSeconds: this.TTL_ONE_YEAR,
        tags: [`${this.prefix}:wards`],
      });

      // Cache grouped by district
      const groupedKey = `${this.prefix}:wards:by-district`;
      const grouped: Record<string, WardEntity[]> = {};
      wards.forEach((w) => {
        if (w.districtId) {
          if (!grouped[w.districtId]) {
            grouped[w.districtId] = [];
          }
          grouped[w.districtId].push(w);
        }
      });
      await this.cacheService.set(groupedKey, grouped, {
        ttlSeconds: this.TTL_ONE_YEAR,
        tags: [`${this.prefix}:wards`],
      });
    } catch (err) {
      this.logger.error(`Failed to set wards to cache: ${String(err)}`);
    }
  }

  /**
   * Xóa cache của provinces
   */
  async clearProvincesCache(): Promise<void> {
    try {
      const tag = `${this.prefix}:provinces`;
      await this.cacheService.deleteKeysByTag(tag);
    } catch (err) {
      this.logger.error(`Failed to clear provinces cache: ${String(err)}`);
    }
  }

  /**
   * Xóa cache của districts
   * @param provinceId - Optional: Nếu có, chỉ xóa districts của province đó (chưa implement, sẽ optimize sau)
   */
  async clearDistrictsCache(provinceId?: string): Promise<void> {
    // TODO: Optimize để chỉ xóa districts của provinceId cụ thể
    void provinceId; // Suppress unused parameter warning
    try {
      // Hiện tại xóa toàn bộ và rebuild (có thể optimize sau)
      const tag = `${this.prefix}:districts`;
      await this.cacheService.deleteKeysByTag(tag);
    } catch (err) {
      this.logger.error(`Failed to clear districts cache: ${String(err)}`);
    }
  }

  /**
   * Xóa cache của wards
   * @param districtId - Optional: Nếu có, chỉ xóa wards của district đó (chưa implement, sẽ optimize sau)
   */
  async clearWardsCache(districtId?: string): Promise<void> {
    // TODO: Optimize để chỉ xóa wards của districtId cụ thể
    void districtId; // Suppress unused parameter warning
    try {
      // Hiện tại xóa toàn bộ và rebuild (có thể optimize sau)
      const tag = `${this.prefix}:wards`;
      await this.cacheService.deleteKeysByTag(tag);
    } catch (err) {
      this.logger.error(`Failed to clear wards cache: ${String(err)}`);
    }
  }

  // ==================== ADDRESS MAPPINGS CACHE (BY PROVIDER) ====================

  /**
   * Cache key format: address:mappings:{provider}:{addressType}
   * addressType: 'provinces' | 'districts' | 'wards'
   */
  private getMappingKey(
    provider: IntegrationProvider,
    addressType: AddressType,
  ): string {
    // Convert AddressType enum to plural form for consistent naming
    const typeKey = `${addressType}s`; // province -> provinces, district -> districts, ward -> wards
    return `${this.prefix}:mappings:${provider}:${typeKey}`;
  }

  private getMappingTag(provider: IntegrationProvider): string {
    return `${this.prefix}:mappings:${provider}`;
  }

  // ==================== PROVINCES MAPPINGS (FLAT STRUCTURE) ====================

  /**
   * Lấy tất cả province mappings của một provider
   * Returns: Record<internalId, MappingData>
   */
  async getProvinceMappings(
    provider: IntegrationProvider,
  ): Promise<Record<string, MappingCacheData>> {
    try {
      const key = this.getMappingKey(provider, AddressType.PROVINCE);
      const mappings =
        await this.cacheService.get<Record<string, MappingCacheData>>(key);
      return mappings || {};
    } catch (err) {
      this.logger.error(`Failed to get province mappings for ${provider}`, err);
      return {};
    }
  }

  /**
   * Set province mappings (flat structure)
   */
  async setProvinceMappings(
    provider: IntegrationProvider,
    mappings: AddressMappingEntity[],
  ): Promise<void> {
    try {
      const key = this.getMappingKey(provider, AddressType.PROVINCE);
      const tag = this.getMappingTag(provider);

      const mappingsMap: Record<string, MappingCacheData> = {};
      mappings.forEach((m) => {
        mappingsMap[m.internalId] = {
          internalId: m.internalId,
          providerAddressId: m.providerAddressId,
          providerAddressName: m.providerAddressName,
          addressType: AddressType.PROVINCE,
          provider,
        };
      });

      await this.cacheService.set(key, mappingsMap, {
        ttlSeconds: this.TTL_ONE_YEAR,
        tags: [tag],
      });
    } catch (err) {
      this.logger.error(`Failed to set province mappings for ${provider}`, err);
    }
  }

  // ==================== DISTRICTS MAPPINGS (NESTED BY PROVINCE) ====================

  /**
   * Lấy district mappings grouped by province
   * Returns: Record<provinceId, Record<districtInternalId, MappingData>>
   */
  async getDistrictMappingsByProvince(
    provider: IntegrationProvider,
  ): Promise<Record<string, Record<string, MappingCacheData>>> {
    try {
      const key = this.getMappingKey(provider, AddressType.DISTRICT);
      const mappings =
        await this.cacheService.get<
          Record<string, Record<string, MappingCacheData>>
        >(key);
      return mappings || {};
    } catch (err) {
      this.logger.error(`Failed to get district mappings for ${provider}`, err);
      return {};
    }
  }

  /**
   * Lấy district mappings của một province cụ thể
   * Returns: Record<districtInternalId, MappingData>
   */
  async getDistrictMappingsForProvince(
    provider: IntegrationProvider,
    provinceId: string,
  ): Promise<Record<string, MappingCacheData>> {
    try {
      const allMappings = await this.getDistrictMappingsByProvince(provider);
      return allMappings[provinceId] || {};
    } catch (err) {
      this.logger.error(
        `Failed to get district mappings for province ${provinceId}`,
        err,
      );
      return {};
    }
  }

  /**
   * Set district mappings (nested by province)
   */
  async setDistrictMappings(
    provider: IntegrationProvider,
    mappings: AddressMappingEntity[],
  ): Promise<void> {
    try {
      const key = this.getMappingKey(provider, AddressType.DISTRICT);
      const tag = this.getMappingTag(provider);

      // Get all districts to find provinceId for each district
      const allDistricts = await this.getDistrictsByProvince();

      // Build nested structure: provinceId -> districtId -> mapping
      const nested: Record<string, Record<string, MappingCacheData>> = {};

      mappings.forEach((m) => {
        // Find which province this district belongs to
        let provinceId: string | null = null;
        for (const [pId, districts] of Object.entries(allDistricts)) {
          if (districts.some((d) => d.id === m.internalId)) {
            provinceId = pId;
            break;
          }
        }

        if (provinceId) {
          if (!nested[provinceId]) {
            nested[provinceId] = {};
          }
          nested[provinceId][m.internalId] = {
            internalId: m.internalId,
            providerAddressId: m.providerAddressId,
            providerAddressName: m.providerAddressName,
            addressType: AddressType.DISTRICT,
            provider,
          };
        }
      });

      await this.cacheService.set(key, nested, {
        ttlSeconds: this.TTL_ONE_YEAR,
        tags: [tag],
      });
    } catch (err) {
      this.logger.error(`Failed to set district mappings for ${provider}`, err);
    }
  }

  // ==================== WARDS MAPPINGS (NESTED BY DISTRICT) ====================

  /**
   * Lấy ward mappings grouped by district
   * Returns: Record<districtId, Record<wardInternalId, MappingData>>
   */
  async getWardMappingsByDistrict(
    provider: IntegrationProvider,
  ): Promise<Record<string, Record<string, MappingCacheData>>> {
    try {
      const key = this.getMappingKey(provider, AddressType.WARD);
      const mappings =
        await this.cacheService.get<
          Record<string, Record<string, MappingCacheData>>
        >(key);
      return mappings || {};
    } catch (err) {
      this.logger.error(`Failed to get ward mappings for ${provider}`, err);
      return {};
    }
  }

  /**
   * Lấy ward mappings của một district cụ thể
   * Returns: Record<wardInternalId, MappingData>
   */
  async getWardMappingsForDistrict(
    provider: IntegrationProvider,
    districtId: string,
  ): Promise<Record<string, MappingCacheData>> {
    try {
      const allMappings = await this.getWardMappingsByDistrict(provider);
      return allMappings[districtId] || {};
    } catch (err) {
      this.logger.error(
        `Failed to get ward mappings for district ${districtId}`,
        err,
      );
      return {};
    }
  }

  /**
   * Set ward mappings (nested by district)
   */
  async setWardMappings(
    provider: IntegrationProvider,
    mappings: AddressMappingEntity[],
  ): Promise<void> {
    try {
      const key = this.getMappingKey(provider, AddressType.WARD);
      const tag = this.getMappingTag(provider);

      // Get all wards to find districtId for each ward
      const allWards = await this.getWardsByDistrict();

      // Build nested structure: districtId -> wardId -> mapping
      const nested: Record<string, Record<string, MappingCacheData>> = {};

      mappings.forEach((m) => {
        // Find which district this ward belongs to
        let districtId: string | null = null;
        for (const [dId, wards] of Object.entries(allWards)) {
          if (wards.some((w) => w.id === m.internalId)) {
            districtId = dId;
            break;
          }
        }

        if (districtId) {
          if (!nested[districtId]) {
            nested[districtId] = {};
          }
          nested[districtId][m.internalId] = {
            internalId: m.internalId,
            providerAddressId: m.providerAddressId,
            providerAddressName: m.providerAddressName,
            addressType: AddressType.WARD,
            provider,
          };
        }
      });

      await this.cacheService.set(key, nested, {
        ttlSeconds: this.TTL_ONE_YEAR,
        tags: [tag],
      });
    } catch (err) {
      this.logger.error(`Failed to set ward mappings for ${provider}`, err);
    }
  }

  // ==================== LEGACY/BACKWARD COMPATIBLE METHODS ====================

  /**
   * Lấy tất cả mappings của một provider và address type (flatten)
   * Returns: Record<internalId, MappingCacheData>
   * @deprecated Use getProvinceMappings/getDistrictMappingsByProvince/getWardMappingsByDistrict instead
   */
  async getAllMappingsByType(
    provider: IntegrationProvider,
    addressType: AddressType,
  ): Promise<Record<string, MappingCacheData>> {
    try {
      if (addressType === AddressType.PROVINCE) {
        return await this.getProvinceMappings(provider);
      } else if (addressType === AddressType.DISTRICT) {
        // Flatten nested structure
        const nested = await this.getDistrictMappingsByProvince(provider);
        const flat: Record<string, MappingCacheData> = {};
        Object.values(nested).forEach((provinceMappings) => {
          Object.entries(provinceMappings).forEach(([internalId, mapping]) => {
            flat[internalId] = mapping;
          });
        });
        return flat;
      } else {
        // Flatten nested structure
        const nested = await this.getWardMappingsByDistrict(provider);
        const flat: Record<string, MappingCacheData> = {};
        Object.values(nested).forEach((districtMappings) => {
          Object.entries(districtMappings).forEach(([internalId, mapping]) => {
            flat[internalId] = mapping;
          });
        });
        return flat;
      }
    } catch (err) {
      this.logger.error(
        `Failed to get all mappings from cache: provider=${provider}, type=${addressType}`,
        err,
      );
      return {};
    }
  }

  /**
   * Lấy tất cả mappings của một provider (new structure with nesting)
   */
  async getAllMappingsByProvider(provider: IntegrationProvider): Promise<{
    provinces: Record<string, MappingCacheData>;
    districts: Record<string, Record<string, MappingCacheData>>;
    wards: Record<string, Record<string, MappingCacheData>>;
  }> {
    try {
      const [provinces, districts, wards] = await Promise.all([
        this.getProvinceMappings(provider),
        this.getDistrictMappingsByProvince(provider),
        this.getWardMappingsByDistrict(provider),
      ]);
      return { provinces, districts, wards };
    } catch (err) {
      this.logger.error(
        `Failed to get all mappings for provider ${provider}`,
        err,
      );
      return { provinces: {}, districts: {}, wards: {} };
    }
  }

  /**
   * Lưu một mapping vào cache (không cache metadata)
   */
  async setMapping(
    provider: IntegrationProvider,
    addressType: AddressType,
    internalId: string,
    providerAddressId: string,
    providerAddressName?: string,
  ): Promise<void> {
    try {
      const key = this.getMappingKey(provider, addressType);
      const tag = this.getMappingTag(provider);

      // Lấy existing mappings
      const existingMappings =
        (await this.cacheService.get<Record<string, MappingCacheData>>(key)) ||
        {};

      // Update mapping (không cache metadata)
      existingMappings[internalId] = {
        internalId,
        providerAddressId,
        providerAddressName,
        addressType,
        provider,
      };

      await this.cacheService.set(key, existingMappings, {
        ttlSeconds: this.TTL_ONE_YEAR,
        tags: [tag],
      });
    } catch (err) {
      this.logger.error(
        `Failed to set mapping to cache: provider=${provider}, type=${addressType}, internalId=${internalId}`,
        err,
      );
    }
  }

  /**
   * Lưu nhiều mappings cùng lúc (batch operation)
   */
  async setMappingsBatch(
    provider: IntegrationProvider,
    addressType: AddressType,
    mappings: Array<{
      internalId: string;
      providerAddressId: string;
      providerAddressName?: string;
    }>,
  ): Promise<void> {
    if (mappings.length === 0) return;

    try {
      const key = this.getMappingKey(provider, addressType);
      const tag = this.getMappingTag(provider);

      // Lấy existing mappings
      const existingMappings =
        (await this.cacheService.get<Record<string, MappingCacheData>>(key)) ||
        {};

      // Merge new mappings (không cache metadata)
      mappings.forEach((mapping) => {
        existingMappings[mapping.internalId] = {
          internalId: mapping.internalId,
          providerAddressId: mapping.providerAddressId,
          providerAddressName: mapping.providerAddressName,
          addressType,
          provider,
        };
      });

      await this.cacheService.set(key, existingMappings, {
        ttlSeconds: this.TTL_ONE_YEAR,
        tags: [tag],
      });
    } catch (err) {
      this.logger.error(
        `Failed to set batch mappings to cache: provider=${provider}, type=${addressType}`,
        err,
      );
    }
  }

  /**
   * Load toàn bộ mappings từ database vào cache (uses new nested structure)
   */
  async loadMappingsToCache(
    provider: IntegrationProvider,
    addressType: AddressType,
    mappings: AddressMappingEntity[],
  ): Promise<void> {
    if (mappings.length === 0) return;

    if (addressType === AddressType.PROVINCE) {
      await this.setProvinceMappings(provider, mappings);
    } else if (addressType === AddressType.DISTRICT) {
      await this.setDistrictMappings(provider, mappings);
    } else {
      await this.setWardMappings(provider, mappings);
    }
  }

  /**
   * Xóa một mapping khỏi cache
   */
  async deleteMapping(
    provider: IntegrationProvider,
    addressType: AddressType,
    internalId: string,
  ): Promise<void> {
    try {
      const key = this.getMappingKey(provider, addressType);
      const tag = this.getMappingTag(provider);

      const existingMappings =
        await this.cacheService.get<Record<string, MappingCacheData>>(key);

      if (!existingMappings || !existingMappings[internalId]) {
        return;
      }

      delete existingMappings[internalId];

      await this.cacheService.set(key, existingMappings, {
        ttlSeconds: this.TTL_ONE_YEAR,
        tags: [tag],
      });
    } catch (err) {
      this.logger.error(
        `Failed to delete mapping from cache: provider=${provider}, type=${addressType}, internalId=${internalId}`,
        err,
      );
    }
  }

  /**
   * Xóa cache của một provider (toàn bộ hoặc một loại cụ thể)
   */
  async clearProviderCache(
    provider: IntegrationProvider,
    addressType?: AddressType,
  ): Promise<void> {
    try {
      if (addressType) {
        // Xóa một loại mapping cụ thể bằng pattern
        const pattern = this.getMappingKey(provider, addressType);
        await this.cacheService.deleteByPattern(pattern);
      } else {
        // Xóa tất cả mappings của provider
        const pattern = `${this.prefix}:mappings:${provider}:*`;
        await this.cacheService.deleteByPattern(pattern);
      }
    } catch (err) {
      this.logger.error(
        `Failed to clear provider cache: provider=${provider}, type=${addressType || "all"}`,
        err,
      );
    }
  }

  // ==================== HELPER METHODS & BACKWARD COMPATIBILITY ====================

  /**
   * Backward compatibility: getProvinces() -> getProvincesMap()
   */
  async getProvinces(): Promise<Record<string, ProvinceEntity>> {
    return this.getProvincesMap();
  }

  /**
   * Backward compatibility: getDistricts() -> getDistrictsMap()
   */
  async getDistricts(): Promise<Record<string, DistrictEntity>> {
    return this.getDistrictsMap();
  }

  /**
   * Backward compatibility: getWards() -> getWardsMap()
   */
  async getWards(): Promise<Record<string, WardEntity>> {
    return this.getWardsMap();
  }

  /**
   * Backward compatibility: getAllMappings() -> getAllMappingsByType()
   */
  async getAllMappings(
    provider: IntegrationProvider,
    addressType: AddressType,
  ): Promise<Record<string, MappingCacheData>> {
    return this.getAllMappingsByType(provider, addressType);
  }

  /**
   * Xóa toàn bộ cache
   */
  async clearAllCache(): Promise<void> {
    try {
      const pattern = `${this.prefix}:*`;
      await this.cacheService.deleteByPattern(pattern);
    } catch (err) {
      this.logger.error(`Failed to clear all address cache: ${String(err)}`);
    }
  }
}
