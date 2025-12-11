import { Injectable, Inject, Logger } from "@nestjs/common";
import { ProvinceRepositoryToken } from "src/shared/tokens/di.tokens";
import { IProvinceRepository } from "../../domain/repositories/province.repository.interface";
import { ProvinceEntity } from "../../domain/entities/province.entity";
import { AddressCacheService } from "../../domain/services/address-cache.service";
import { FindAddressQueryDto } from "../dto/find-address-query.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { AddressMappingLoaderService } from "../../domain/services/address-mapping-loader.service";

@Injectable()
export class FindProvincesUseCase {
  private readonly logger = new Logger(FindProvincesUseCase.name);

  constructor(
    @Inject(ProvinceRepositoryToken)
    private readonly repository: IProvinceRepository,
    private readonly cacheService: AddressCacheService,
    private readonly mappingLoaderService: AddressMappingLoaderService,
  ) {}

  async execute(
    dto?: FindAddressQueryDto,
  ): Promise<PaginatedResult<ProvinceEntity> | ProvinceEntity[]> {
    // Nếu có pagination/search, dùng method mới
    if (dto && (dto.page || dto.search || dto.includeMappings)) {
      const result = await this.repository.findAllPaginated({
        search: dto.search,
        page: dto.page || 1,
        limit: dto.limit || 20,
      });

      // Load mappings nếu includeMappings = true
      if (dto.includeMappings) {
        await this.mappingLoaderService.loadMappingsForProvinces(result.data);
      }

      return result;
    }

    // Legacy: Thử lấy từ cache trước
    const cached = await this.cacheService.getProvinces();
    const cachedArray = Object.values(cached);
    if (cachedArray.length > 0) {
      return cachedArray;
    }

    // Nếu không có trong cache, lấy từ database
    const provinces = await this.repository.findAll();

    // Lưu vào cache (không await để không block response)
    this.cacheService.setProvinces(provinces).catch((err) => {
      this.logger.error(
        "Failed to cache provinces",
        err instanceof Error ? err.stack : String(err),
      );
    });

    return provinces;
  }
}
