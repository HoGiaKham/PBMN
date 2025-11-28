import { Injectable, Inject } from "@nestjs/common";
import { ProvinceRepositoryToken } from "src/shared/tokens/di.tokens";
import { IProvinceRepository } from "../../domain/repositories/province.repository.interface";
import { ProvinceEntity } from "../../domain/entities/province.entity";

@Injectable()
export class FindProvincesUseCase {
  constructor(
    @Inject(ProvinceRepositoryToken)
    private readonly repository: IProvinceRepository,
  ) {}

  async execute(): Promise<ProvinceEntity[]> {
    return this.repository.findAll();
  }
}

