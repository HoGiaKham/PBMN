import { Injectable, Inject, NotFoundException, ConflictException } from "@nestjs/common";
import { WardRepositoryToken, DistrictRepositoryToken } from "src/shared/tokens/di.tokens";
import { IWardRepository } from "../../domain/repositories/ward.repository.interface";
import { IDistrictRepository } from "../../domain/repositories/district.repository.interface";
import { UpdateWardDto } from "../dto/update-ward.dto";

@Injectable()
export class UpdateWardUseCase {
  constructor(
    @Inject(WardRepositoryToken)
    private readonly repository: IWardRepository,
    @Inject(DistrictRepositoryToken)
    private readonly districtRepository: IDistrictRepository,
  ) {}

  async execute(id: string, dto: UpdateWardDto): Promise<void> {
    const ward = await this.repository.findById(id);
    if (!ward) {
      throw new NotFoundException(`Ward with id ${id} not found`);
    }

    // Check if district exists (if updating districtId)
    if (dto.districtId) {
      const district = await this.districtRepository.findById(dto.districtId);
      if (!district) {
        throw new NotFoundException(`District with id ${dto.districtId} not found`);
      }
    }

    // Check if code already exists (if updating code)
    if (dto.code && dto.code !== ward.code) {
      const existing = await this.repository.findByCode(dto.code);
      if (existing) {
        throw new ConflictException(`Ward with code ${dto.code} already exists`);
      }
    }

    await this.repository.update(id, dto);
  }
}

