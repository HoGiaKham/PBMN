import { Injectable, Logger } from "@nestjs/common";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import { AddressType, AddressMappingEntity } from "../entities/address-mapping.entity";
import { ProvinceEntity } from "../entities/province.entity";
import { DistrictEntity } from "../entities/district.entity";
import { WardEntity } from "../entities/ward.entity";

/**
 * Unified Cache Service cho Address Data và Mappings
 * 
 * Cache Structure (using CacheService):
 * 
 * 1. Address Data (Map structure for O(1) lookup):
 *    - address:provinces -> Record<string, ProvinceEntity> [tag: address:provinces]
 *    - address:districts -> Record<string, DistrictEntity> [tag: address:districts]
 *    - address:wards -> Record<string, WardEntity> [tag: address:wards]
 * 
 * 2. Address Mappings (Map structure for O(1) lookup):
 *    - address:mappings:{provider}:{addressType} -> Record<string, mapping data> [tag: address:mappings:{provider}:{addressType}]
 *      Key trong Record là internalId, value là { providerAddressId, providerAddressName, metadata }
 */
@Injectable()
export class AddressCacheService {
  private readonly logger = new Logger(AddressCacheService.name);
  private readonly prefix = "address";
  private readonly TTL_ONE_YEAR = 86400 * 365; // 1 năm

  constructor(private readonly cacheService: CacheService) {}

  // ==================== Address Data Cache ====================

  /**
   * Lấy tất cả provinces từ cache (Map structure)
   */
  async getProvinces(): Promise<Record<string, ProvinceEntity>> {
    try {
      const key = `${this.prefix}:provinces`;
      const provinces = await this.cacheService.get<Record<string, ProvinceEntity>>(key);
      return provinces || {};
    } catch (err) {
      this.logger.error(`Failed to get provinces from cache: ${String(err)}`);
      return {};
    }
  }

  /**
   * Lưu toàn bộ provinces vào cache (Map structure)
   */
  async setProvinces(provinces: ProvinceEntity[]): Promise<void> {
    try {
      const key = `${this.prefix}:provinces`;
      const tag = `${this.prefix}:provinces`;
      
      // Convert array to Record/Map for O(1) lookup
      const provincesMap: Record<string, ProvinceEntity> = {};
      for (const province of provinces) {
        provincesMap[province.id] = province;
      }

      await this.cacheService.set(key, provincesMap, {
        ttlSeconds: this.TTL_ONE_YEAR,
        tags: [tag],
      });
    } catch (err) {
      this.logger.error(`Failed to set provinces to cache: ${String(err)}`);
    }
  }

  /**
   * Lấy một province từ cache (O(1) lookup từ Map)
   */
  async getProvince(id: string): Promise<ProvinceEntity | null> {
    try {
      const provinces = await this.getProvinces();
      return provinces[id] || null;
    } catch (err) {
      this.logger.error(`Failed to get province ${id} from cache: ${String(err)}`);
      return null;
    }
  }

  /**
   * Lấy tất cả districts từ cache (Map structure)
   */
  async getDistricts(): Promise<Record<string, DistrictEntity>> {
    try {
      const key = `${this.prefix}:districts`;
      const districts = await this.cacheService.get<Record<string, DistrictEntity>>(key);
      return districts || {};
    } catch (err) {
      this.logger.error(`Failed to get districts from cache: ${String(err)}`);
      return {};
    }
  }

  /**
   * Lưu toàn bộ districts vào cache (Map structure)
   */
  async setDistricts(districts: DistrictEntity[]): Promise<void> {
    try {
      const key = `${this.prefix}:districts`;
      const tag = `${this.prefix}:districts`;
      
      // Convert array to Record/Map for O(1) lookup
      const districtsMap: Record<string, DistrictEntity> = {};
      for (const district of districts) {
        districtsMap[district.id] = district;
      }

      await this.cacheService.set(key, districtsMap, {
        ttlSeconds: this.TTL_ONE_YEAR,
        tags: [tag],
      });
    } catch (err) {
      this.logger.error(`Failed to set districts to cache: ${String(err)}`);
    }
  }

  /**
   * Lấy một district từ cache (O(1) lookup từ Map)
   */
  async getDistrict(id: string): Promise<DistrictEntity | null> {
    try {
      const districts = await this.getDistricts();
      return districts[id] || null;
    } catch (err) {
      this.logger.error(`Failed to get district ${id} from cache: ${String(err)}`);
      return null;
    }
  }

  /**
   * Lấy districts theo provinceId từ cache (filter từ hash)
   */
  async getDistrictsByProvinceId(provinceId: string): Promise<Record<string, DistrictEntity>> {
    try {
      const allDistricts = await this.getDistricts();
      const result: Record<string, DistrictEntity> = {};
      
      for (const [id, district] of Object.entries(allDistricts)) {
        if (district.provinceId === provinceId) {
          result[id] = district;
        }
      }
      
      return result;
    } catch (err) {
      this.logger.error(`Failed to get districts by provinceId ${provinceId} from cache: ${String(err)}`);
      return {};
    }
  }

  /**
   * Lấy tất cả wards từ cache (Map structure)
   */
  async getWards(): Promise<Record<string, WardEntity>> {
    try {
      const key = `${this.prefix}:wards`;
      const wards = await this.cacheService.get<Record<string, WardEntity>>(key);
      return wards || {};
    } catch (err) {
      this.logger.error(`Failed to get wards from cache: ${String(err)}`);
      return {};
    }
  }

  /**
   * Lưu toàn bộ wards vào cache (Map structure)
   */
  async setWards(wards: WardEntity[]): Promise<void> {
    try {
      const key = `${this.prefix}:wards`;
      const tag = `${this.prefix}:wards`;
      
      // Convert array to Record/Map for O(1) lookup
      const wardsMap: Record<string, WardEntity> = {};
      for (const ward of wards) {
        wardsMap[ward.id] = ward;
      }

      await this.cacheService.set(key, wardsMap, {
        ttlSeconds: this.TTL_ONE_YEAR,
        tags: [tag],
      });
    } catch (err) {
      this.logger.error(`Failed to set wards to cache: ${String(err)}`);
    }
  }

  /**
   * Lấy một ward từ cache (O(1) lookup từ Map)
   */
  async getWard(id: string): Promise<WardEntity | null> {
    try {
      const wards = await this.getWards();
      return wards[id] || null;
    } catch (err) {
      this.logger.error(`Failed to get ward ${id} from cache: ${String(err)}`);
      return null;
    }
  }

  /**
   * Lấy wards theo districtId từ cache (filter từ hash)
   */
  async getWardsByDistrictId(districtId: string): Promise<Record<string, WardEntity>> {
    try {
      const allWards = await this.getWards();
      const result: Record<string, WardEntity> = {};
      
      for (const [id, ward] of Object.entries(allWards)) {
        if (ward.districtId === districtId) {
          result[id] = ward;
        }
      }
      
      return result;
    } catch (err) {
      this.logger.error(`Failed to get wards by districtId ${districtId} from cache: ${String(err)}`);
      return {};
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

  // ==================== Address Mapping Cache ====================

  /**
   * Lấy cache key cho provider và address type (Map structure)
   */
  private getMappingKey(provider: IntegrationProvider, addressType: AddressType): string {
    return `${this.prefix}:mappings:${provider}:${addressType}`;
  }

  /**
   * Lấy tag cho provider và address type
   */
  private getMappingTag(provider: IntegrationProvider, addressType: AddressType): string {
    return `${this.prefix}:mappings:${provider}:${addressType}`;
  }

  /**
   * Lấy mapping từ cache (O(1) lookup từ Map)
   */
  async getMapping(
    provider: IntegrationProvider,
    addressType: AddressType,
    internalId: string,
  ): Promise<{ providerAddressId: string; providerAddressName?: string; metadata?: Record<string, any> } | null> {
    try {
      const key = this.getMappingKey(provider, addressType);
      const mappings = await this.cacheService.get<Record<string, { providerAddressId: string; providerAddressName?: string; metadata?: Record<string, any> }>>(key);
      return mappings?.[internalId] || null;
    } catch (err) {
      this.logger.error(
        `Failed to get mapping from cache: provider=${provider}, type=${addressType}, internalId=${internalId}`,
        err,
      );
      return null;
    }
  }

  /**
   * Lưu mapping vào cache (Map structure)
   */
  async setMapping(
    provider: IntegrationProvider,
    addressType: AddressType,
    internalId: string,
    providerAddressId: string,
    providerAddressName?: string,
    metadata?: Record<string, any>,
  ): Promise<void> {
    try {
      const key = this.getMappingKey(provider, addressType);
      const tag = this.getMappingTag(provider, addressType);
      
      // Lấy existing mappings hoặc tạo mới
      const existingMappings = await this.cacheService.get<Record<string, { providerAddressId: string; providerAddressName?: string; metadata?: Record<string, any> }>>(key) || {};
      
      // Update mapping trong Map
      existingMappings[internalId] = {
        providerAddressId,
        providerAddressName,
        metadata,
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
   * Lưu nhiều mappings cùng lúc (batch operation - Map structure)
   */
  async setMappings(
    provider: IntegrationProvider,
    addressType: AddressType,
    mappings: Array<{
      internalId: string;
      providerAddressId: string;
      providerAddressName?: string;
      metadata?: Record<string, any>;
    }>,
  ): Promise<void> {
    if (mappings.length === 0) return;

    try {
      const key = this.getMappingKey(provider, addressType);
      const tag = this.getMappingTag(provider, addressType);

      // Lấy existing mappings hoặc tạo mới
      const existingMappings = await this.cacheService.get<Record<string, { providerAddressId: string; providerAddressName?: string; metadata?: Record<string, any> }>>(key) || {};

      // Merge new mappings vào Map
      for (const mapping of mappings) {
        existingMappings[mapping.internalId] = {
          providerAddressId: mapping.providerAddressId,
          providerAddressName: mapping.providerAddressName,
          metadata: mapping.metadata,
        };
      }

      // Lưu toàn bộ Map một lần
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
   * Xóa mapping khỏi cache (update Map structure)
   */
  async deleteMapping(
    provider: IntegrationProvider,
    addressType: AddressType,
    internalId: string,
  ): Promise<void> {
    try {
      const key = this.getMappingKey(provider, addressType);
      const tag = this.getMappingTag(provider, addressType);
      
      // Lấy existing mappings
      const existingMappings = await this.cacheService.get<Record<string, { providerAddressId: string; providerAddressName?: string; metadata?: Record<string, any> }>>(key);
      
      if (!existingMappings || !existingMappings[internalId]) {
        return; // Không có mapping để xóa
      }

      // Xóa mapping khỏi Map
      delete existingMappings[internalId];

      // Lưu lại Map đã cập nhật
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
   * Xóa toàn bộ cache của một provider và address type
   */
  async clearProviderCache(
    provider: IntegrationProvider,
    addressType?: AddressType,
  ): Promise<void> {
    try {
      if (addressType) {
        const tag = this.getMappingTag(provider, addressType);
        await this.cacheService.deleteKeysByTag(tag);
      } else {
        // Xóa tất cả mappings của provider
        // Pattern sẽ được prepend với "cache:" prefix trong CacheService
        const pattern = `${this.prefix}:mapping:${provider}:*`;
        await this.cacheService.deleteByPattern(pattern);
      }
    } catch (err) {
      this.logger.error(
        `Failed to clear provider cache: provider=${provider}, type=${addressType || "all"}`,
        err,
      );
    }
  }

  /**
   * Load toàn bộ mappings của một provider và address type vào cache từ database
   */
  async loadMappingsToCache(
    provider: IntegrationProvider,
    addressType: AddressType,
    mappings: AddressMappingEntity[],
  ): Promise<void> {
    if (mappings.length === 0) return;

    const cacheData = mappings.map((m) => ({
      internalId: m.internalId,
      providerAddressId: m.providerAddressId,
      providerAddressName: m.providerAddressName,
      metadata: m.metadata,
    }));

    await this.setMappings(provider, addressType, cacheData);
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
