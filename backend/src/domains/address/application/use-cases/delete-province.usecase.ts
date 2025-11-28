import { Injectable, Inject, NotFoundException } from "@nestjs/common";
import { ProvinceRepositoryToken } from "src/shared/tokens/di.tokens";
import { IProvinceRepository } from "../../domain/repositories/province.repository.interface";

@Injectable()
export class DeleteProvinceUseCase {
  constructor(
    @Inject(ProvinceRepositoryToken)
    private readonly repository: IProvinceRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const province = await this.repository.findById(id);
    if (!province) {
      throw new NotFoundException(`Province with id ${id} not found`);
    }

    await this.repository.delete(id);
  }
}

