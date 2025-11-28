import { Injectable, Inject, ConflictException } from "@nestjs/common";
import { ProvinceRepositoryToken } from "src/shared/tokens/di.tokens";
import { IProvinceRepository } from "../../domain/repositories/province.repository.interface";
import { CreateProvinceDto } from "../dto/create-province.dto";
import { ProvinceEntity } from "../../domain/entities/province.entity";

@Injectable()
export class CreateProvinceUseCase {
  constructor(
    @Inject(ProvinceRepositoryToken)
    private readonly repository: IProvinceRepository,
  ) {}

  async execute(dto: CreateProvinceDto): Promise<ProvinceEntity> {
    // Check if code already exists
    const existing = await this.repository.findByCode(dto.code);
    if (existing) {
      throw new ConflictException(`Province with code ${dto.code} already exists`);
    }

    return this.repository.create(dto);
  }
}

