import {
  Injectable,
  Inject,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import {
  DistrictRepositoryToken,
  ProvinceRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { IDistrictRepository } from "../../domain/repositories/district.repository.interface";
import { IProvinceRepository } from "../../domain/repositories/province.repository.interface";
import { CreateDistrictDto } from "../dto/create-district.dto";
import { DistrictEntity } from "../../domain/entities/district.entity";
import { AddressCacheService } from "../../domain/services/address-cache.service";

@Injectable()
export class CreateDistrictUseCase {
  constructor(
    @Inject(DistrictRepositoryToken)
    private readonly repository: IDistrictRepository,
    @Inject(ProvinceRepositoryToken)
    private readonly provinceRepository: IProvinceRepository,
    private readonly cacheService: AddressCacheService,
  ) {}

  async execute(dto: CreateDistrictDto): Promise<DistrictEntity> {
    // Check if province exists
    const province = await this.provinceRepository.findById(dto.provinceId);
    if (!province) {
      throw new NotFoundException(
        `Province with id ${dto.provinceId} not found`,
      );
    }

    // Check if code already exists
    const existing = await this.repository.findByCode(dto.code);
    if (existing) {
      throw new ConflictException(
        `District with code ${dto.code} already exists`,
      );
    }

    const district = await this.repository.create(dto);

    // Invalidate districts cache của province này
    await this.cacheService.clearDistrictsCache(dto.provinceId);

    return district;
  }
}
