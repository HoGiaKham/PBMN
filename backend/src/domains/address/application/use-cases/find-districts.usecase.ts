import { Injectable, Inject } from "@nestjs/common";
import { DistrictRepositoryToken } from "src/shared/tokens/di.tokens";
import { IDistrictRepository } from "../../domain/repositories/district.repository.interface";
import { DistrictEntity } from "../../domain/entities/district.entity";

@Injectable()
export class FindDistrictsUseCase {
  constructor(
    @Inject(DistrictRepositoryToken)
    private readonly repository: IDistrictRepository,
  ) {}

  async execute(provinceId?: string): Promise<DistrictEntity[]> {
    if (provinceId) {
      return this.repository.findByProvinceId(provinceId);
    }
    return this.repository.findAll();
  }
}

