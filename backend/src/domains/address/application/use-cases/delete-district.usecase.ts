import { Injectable, Inject, NotFoundException } from "@nestjs/common";
import { DistrictRepositoryToken } from "src/shared/tokens/di.tokens";
import { IDistrictRepository } from "../../domain/repositories/district.repository.interface";
import { AddressCacheService } from "../../domain/services/address-cache.service";

@Injectable()
export class DeleteDistrictUseCase {
  constructor(
    @Inject(DistrictRepositoryToken)
    private readonly repository: IDistrictRepository,
    private readonly cacheService: AddressCacheService,
  ) {}

  async execute(id: string): Promise<void> {
    const district = await this.repository.findById(id);
    if (!district) {
      throw new NotFoundException(`District with id ${id} not found`);
    }

    await this.repository.delete(id);

    // Invalidate districts cache của province này (nếu có) và wards cache của district này
    if (district.provinceId) {
      await this.cacheService.clearDistrictsCache(district.provinceId);
    }
    await this.cacheService.clearWardsCache(id);
  }
}

