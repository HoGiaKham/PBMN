import { Injectable, Inject, Logger } from "@nestjs/common";
import { WardRepositoryToken } from "src/shared/tokens/di.tokens";
import { IWardRepository } from "../../domain/repositories/ward.repository.interface";
import { WardEntity } from "../../domain/entities/ward.entity";
import { AddressCacheService } from "../../domain/services/address-cache.service";
import { FindWardsQueryDto } from "../dto/find-wards-query.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { AddressMappingLoaderService } from "../../domain/services/address-mapping-loader.service";

@Injectable()
export class FindWardsUseCase {
  private readonly logger = new Logger(FindWardsUseCase.name);

  constructor(
    @Inject(WardRepositoryToken)
    private readonly repository: IWardRepository,
    private readonly cacheService: AddressCacheService,
    private readonly mappingLoaderService: AddressMappingLoaderService,
  ) {}

  async execute(
    dto?: FindWardsQueryDto | string,
  ): Promise<PaginatedResult<WardEntity> | WardEntity[]> {
    // Legacy: Nếu dto là string (districtId)
    if (typeof dto === "string") {
      const districtId = dto;
      if (!districtId) {
        return this.repository.findAll();
      }

      // Thử lấy từ cache trước
      const cached = await this.cacheService.getWardsByDistrictId(districtId);
      const cachedArray = Object.values(cached);
      if (cachedArray.length > 0) {
        return cachedArray;
      }

      // Nếu không có trong cache, lấy từ database
      const wards = await this.repository.findByDistrictId(districtId);

      // Lưu vào cache (không await để không block response)
      this.cacheService.setWards(wards).catch((err) => {
        this.logger.error(
          `Failed to cache wards for districtId: ${districtId}`,
          err instanceof Error ? err.stack : String(err),
        );
      });

      return wards;
    }

    // New: Nếu có pagination/search/includeMappings
    if (
      dto &&
      (dto.page || dto.search || dto.includeMappings || dto.districtId)
    ) {
      const result = await this.repository.findAllPaginated({
        districtId: dto.districtId,
        search: dto.search,
        page: dto.page || 1,
        limit: dto.limit || 20,
      });

      // Load mappings nếu includeMappings = true
      if (dto.includeMappings) {
        await this.mappingLoaderService.loadMappingsForWards(result.data);
      }

      return result;
    }

    // Fallback: Trả về tất cả
    return this.repository.findAll();
  }
}
