import { Injectable, Inject } from "@nestjs/common";
import { WardRepositoryToken } from "src/shared/tokens/di.tokens";
import { IWardRepository } from "../../domain/repositories/ward.repository.interface";
import { WardEntity } from "../../domain/entities/ward.entity";

@Injectable()
export class FindWardsUseCase {
  constructor(
    @Inject(WardRepositoryToken)
    private readonly repository: IWardRepository,
  ) {}

  async execute(districtId?: string): Promise<WardEntity[]> {
    if (districtId) {
      return this.repository.findByDistrictId(districtId);
    }
    return this.repository.findAll();
  }
}

