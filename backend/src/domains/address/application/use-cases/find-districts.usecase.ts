import { Injectable, Inject, Logger } from "@nestjs/common";
import { DistrictRepositoryToken } from "src/shared/tokens/di.tokens";
import { IDistrictRepository } from "../../domain/repositories/district.repository.interface";
import { DistrictEntity } from "../../domain/entities/district.entity";
import { AddressCacheService } from "../../domain/services/address-cache.service";
import { FindDistrictsQueryDto } from "../dto/find-districts-query.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { AddressMappingLoaderService } from "../../domain/services/address-mapping-loader.service";

@Injectable()
export class FindDistrictsUseCase {
  private readonly logger = new Logger(FindDistrictsUseCase.name);

  constructor(
    @Inject(DistrictRepositoryToken)
    private readonly repository: IDistrictRepository,
    private readonly cacheService: AddressCacheService,
    private readonly mappingLoaderService: AddressMappingLoaderService,
  ) {}

  async execute(
    dto?: FindDistrictsQueryDto | string,
  ): Promise<PaginatedResult<DistrictEntity> | DistrictEntity[]> {
    // Legacy: Nếu dto là string (provinceId)
    if (typeof dto === "string") {
      const provinceId = dto;
      if (!provinceId) {
        return this.repository.findAll();
      }

      // Thử lấy từ cache trước
      const cached =
        await this.cacheService.getDistrictsByProvinceId(provinceId);
      const cachedArray = Object.values(cached);
      if (cachedArray.length > 0) {
        return cachedArray;
      }

      // Nếu không có trong cache, lấy từ database
      const districts = await this.repository.findByProvinceId(provinceId);

      // Lưu vào cache (không await để không block response)
      this.cacheService.setDistricts(districts).catch((err) => {
        this.logger.error(
          `Failed to cache districts for provinceId: ${provinceId}`,
          err instanceof Error ? err.stack : String(err),
        );
      });

      return districts;
    }

    // New: Nếu có pagination/search/includeMappings
    if (
      dto &&
      (dto.page || dto.search || dto.includeMappings || dto.provinceId)
    ) {
      const result = await this.repository.findAllPaginated({
        provinceId: dto.provinceId,
        search: dto.search,
        page: dto.page || 1,
        limit: dto.limit || 20,
      });

      // Load mappings nếu includeMappings = true
      if (dto.includeMappings) {
        await this.mappingLoaderService.loadMappingsForDistricts(result.data);
      }

      return result;
    }

    // Fallback: Trả về tất cả
    return this.repository.findAll();
  }
}
