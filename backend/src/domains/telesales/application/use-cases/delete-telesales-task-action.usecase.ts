import {
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ITelesalesTaskActionRepository } from "../../domain/repositories/telesales-task-action.repository.interface";
import { TelesalesTaskActionRepositoryToken } from "src/shared/tokens/di.tokens";

@Injectable()
export class DeleteTelesalesTaskActionUseCase {
  constructor(
    @Inject(TelesalesTaskActionRepositoryToken)
    private readonly actionRepository: ITelesalesTaskActionRepository,
  ) {}

  /**
   * Execute use case: Xóa action
   */
  async execute(id: string): Promise<void> {
    await this.ensureActionExists(id);
    await this.actionRepository.delete(id);
  }

  private async ensureActionExists(id: string) {
    const action = await this.actionRepository.findById(id);
    if (!action) {
      throw new NotFoundException(`TelesalesTaskAction with id ${id} not found`);
    }
  }
}

