import { Injectable, Inject, NotFoundException } from "@nestjs/common";
import { WardRepositoryToken } from "src/shared/tokens/di.tokens";
import { IWardRepository } from "../../domain/repositories/ward.repository.interface";

@Injectable()
export class DeleteWardUseCase {
  constructor(
    @Inject(WardRepositoryToken)
    private readonly repository: IWardRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const ward = await this.repository.findById(id);
    if (!ward) {
      throw new NotFoundException(`Ward with id ${id} not found`);
    }

    await this.repository.delete(id);
  }
}

