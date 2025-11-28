import { Injectable, Inject, NotFoundException } from "@nestjs/common";
import { DistrictRepositoryToken } from "src/shared/tokens/di.tokens";
import { IDistrictRepository } from "../../domain/repositories/district.repository.interface";

@Injectable()
export class DeleteDistrictUseCase {
  constructor(
    @Inject(DistrictRepositoryToken)
    private readonly repository: IDistrictRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const district = await this.repository.findById(id);
    if (!district) {
      throw new NotFoundException(`District with id ${id} not found`);
    }

    await this.repository.delete(id);
  }
}

