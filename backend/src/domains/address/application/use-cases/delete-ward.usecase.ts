import { Injectable, Inject, NotFoundException } from "@nestjs/common";
import { WardRepositoryToken } from "src/shared/tokens/di.tokens";
import { IWardRepository } from "../../domain/repositories/ward.repository.interface";
import { AddressCacheService } from "../../domain/services/address-cache.service";

@Injectable()
export class DeleteWardUseCase {
  constructor(
    @Inject(WardRepositoryToken)
    private readonly repository: IWardRepository,
    private readonly cacheService: AddressCacheService,
  ) {}

  async execute(id: string): Promise<void> {
    const ward = await this.repository.findById(id);
    if (!ward) {
      throw new NotFoundException(`Ward with id ${id} not found`);
    }

    await this.repository.delete(id);

    // Invalidate wards cache của district này (nếu có)
    if (ward.districtId) {
      await this.cacheService.clearWardsCache(ward.districtId);
    }
  }
}

