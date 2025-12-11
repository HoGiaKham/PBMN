import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ITelesalesTaskStatusRepository } from "../../domain/repositories/telesales-task-status.repository.interface";
import { TelesalesTaskStatusRepositoryToken } from "src/shared/tokens/di.tokens";
import {
  TelesalesTaskActivityRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { ITelesalesTaskActivityRepository } from "../../domain/repositories/telesales-task-activity.repository.interface";

@Injectable()
export class DeleteTelesalesTaskStatusUseCase {
  constructor(
    @Inject(TelesalesTaskStatusRepositoryToken)
    private readonly statusRepository: ITelesalesTaskStatusRepository,
    @Inject(TelesalesTaskActivityRepositoryToken)
    private readonly activityRepository: ITelesalesTaskActivityRepository,
  ) {}

  /**
   * Execute use case: Xóa status
   */
  async execute(id: string): Promise<void> {
    const status = await this.statusRepository.findById(id);
    if (!status) {
      throw new NotFoundException(
        `TelesalesTaskStatus with id ${id} not found`,
      );
    }

    // Kiểm tra xem status có đang được sử dụng trong activities không
    const isUsed = await this.activityRepository.isStatusUsed(id);
    if (isUsed) {
      throw new BadRequestException(
        `Không thể xóa trạng thái "${status.label}" vì đang được sử dụng trong các activity. Vui lòng xóa các activity liên quan trước.`,
      );
    }

    await this.statusRepository.delete(id);
  }
}

