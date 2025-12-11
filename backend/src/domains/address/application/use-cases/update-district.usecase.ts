import {
  Injectable,
  Inject,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import {
  DistrictRepositoryToken,
  ProvinceRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { IDistrictRepository } from "../../domain/repositories/district.repository.interface";
import { IProvinceRepository } from "../../domain/repositories/province.repository.interface";
import { UpdateDistrictDto } from "../dto/update-district.dto";
import { AddressCacheService } from "../../domain/services/address-cache.service";

@Injectable()
export class UpdateDistrictUseCase {
  constructor(
    @Inject(DistrictRepositoryToken)
    private readonly repository: IDistrictRepository,
    @Inject(ProvinceRepositoryToken)
    private readonly provinceRepository: IProvinceRepository,
    private readonly cacheService: AddressCacheService,
  ) {}

  async execute(id: string, dto: UpdateDistrictDto): Promise<void> {
    const district = await this.repository.findById(id);
    if (!district) {
      throw new NotFoundException(`District with id ${id} not found`);
    }

    // Check if province exists (if updating provinceId)
    if (dto.provinceId) {
      const province = await this.provinceRepository.findById(dto.provinceId);
      if (!province) {
        throw new NotFoundException(
          `Province with id ${dto.provinceId} not found`,
        );
      }
    }

    // Check if code already exists (if updating code)
    if (dto.code && dto.code !== district.code) {
      const existing = await this.repository.findByCode(dto.code);
      if (existing) {
        throw new ConflictException(
          `District with code ${dto.code} already exists`,
        );
      }
    }

    await this.repository.update(id, dto);

    // Invalidate districts cache của province cũ và mới (nếu có thay đổi)
    if (district.provinceId) {
      await this.cacheService.clearDistrictsCache(district.provinceId);
    }
    if (dto.provinceId && dto.provinceId !== district.provinceId) {
      await this.cacheService.clearDistrictsCache(dto.provinceId);
    }
  }
}
