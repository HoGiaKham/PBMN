import {
  Injectable,
  Inject,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import {
  WardRepositoryToken,
  DistrictRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { IWardRepository } from "../../domain/repositories/ward.repository.interface";
import { IDistrictRepository } from "../../domain/repositories/district.repository.interface";
import { CreateWardDto } from "../dto/create-ward.dto";
import { WardEntity } from "../../domain/entities/ward.entity";
import { AddressCacheService } from "../../domain/services/address-cache.service";

@Injectable()
export class CreateWardUseCase {
  constructor(
    @Inject(WardRepositoryToken)
    private readonly repository: IWardRepository,
    @Inject(DistrictRepositoryToken)
    private readonly districtRepository: IDistrictRepository,
    private readonly cacheService: AddressCacheService,
  ) {}

  async execute(dto: CreateWardDto): Promise<WardEntity> {
    // Check if district exists
    const district = await this.districtRepository.findById(dto.districtId);
    if (!district) {
      throw new NotFoundException(
        `District with id ${dto.districtId} not found`,
      );
    }

    // Check if code already exists
    const existing = await this.repository.findByCode(dto.code);
    if (existing) {
      throw new ConflictException(`Ward with code ${dto.code} already exists`);
    }

    const ward = await this.repository.create(dto);

    // Invalidate wards cache của district này
    await this.cacheService.clearWardsCache(dto.districtId);

    return ward;
  }
}
