import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ITelesalesTaskActionRepository } from "../../domain/repositories/telesales-task-action.repository.interface";
import { TelesalesTaskActionRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskActivityRepositoryToken } from "src/shared/tokens/di.tokens";
import { ITelesalesTaskActivityRepository } from "../../domain/repositories/telesales-task-activity.repository.interface";

@Injectable()
export class DeleteTelesalesTaskActionUseCase {
  constructor(
    @Inject(TelesalesTaskActionRepositoryToken)
    private readonly actionRepository: ITelesalesTaskActionRepository,
    @Inject(TelesalesTaskActivityRepositoryToken)
    private readonly activityRepository: ITelesalesTaskActivityRepository,
  ) {}

  /**
   * Execute use case: Xóa action
   */
  async execute(id: string): Promise<void> {
    const action = await this.ensureActionExists(id);

    // Kiểm tra xem action có đang được sử dụng trong activities không
    const isUsed = await this.activityRepository.isActionUsed(id);
    if (isUsed) {
      throw new BadRequestException(
        `Không thể xóa hành động "${action.label}" vì đang được sử dụng trong các activity. Vui lòng xóa các activity liên quan trước.`,
      );
    }

    await this.actionRepository.delete(id);
  }

  private async ensureActionExists(id: string) {
    const action = await this.actionRepository.findById(id);
    if (!action) {
      throw new NotFoundException(
        `TelesalesTaskAction with id ${id} not found`,
      );
    }
    return action;
  }
}
