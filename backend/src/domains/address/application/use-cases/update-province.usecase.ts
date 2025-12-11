import {
  Injectable,
  Inject,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { ProvinceRepositoryToken } from "src/shared/tokens/di.tokens";
import { IProvinceRepository } from "../../domain/repositories/province.repository.interface";
import { UpdateProvinceDto } from "../dto/update-province.dto";
import { AddressCacheService } from "../../domain/services/address-cache.service";

@Injectable()
export class UpdateProvinceUseCase {
  constructor(
    @Inject(ProvinceRepositoryToken)
    private readonly repository: IProvinceRepository,
    private readonly cacheService: AddressCacheService,
  ) {}

  async execute(id: string, dto: UpdateProvinceDto): Promise<void> {
    const province = await this.repository.findById(id);
    if (!province) {
      throw new NotFoundException(`Province with id ${id} not found`);
    }

    // Check if code already exists (if updating code)
    if (dto.code && dto.code !== province.code) {
      const existing = await this.repository.findByCode(dto.code);
      if (existing) {
        throw new ConflictException(
          `Province with code ${dto.code} already exists`,
        );
      }
    }

    await this.repository.update(id, dto);

    // Invalidate provinces cache
    await this.cacheService.clearProvincesCache();
  }
}
