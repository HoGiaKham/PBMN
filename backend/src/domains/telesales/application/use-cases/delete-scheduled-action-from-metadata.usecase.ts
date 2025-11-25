import { Injectable, NotFoundException, Inject } from "@nestjs/common";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { TelesalesTaskRepositoryToken } from "src/shared/tokens/di.tokens";

@Injectable()
export class DeleteScheduledActionFromMetadataUseCase {
  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
  ) {}

  /**
   * Execute use case: Xóa scheduled action khỏi schedulerMetadata
   */
  async execute(
    taskId: string,
    jobId: string,
    actionId: string,
    activityId: string,
  ): Promise<void> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new NotFoundException(`TelesalesTask with id ${taskId} not found`);
    }

    if (!task.schedulerMetadata || task.schedulerMetadata.length === 0) {
      return;
    }

    // Lọc bỏ scheduled action đã thực hiện (match theo jobId hoặc actionId + activityId)
    const updatedSchedulerMetadata = task.schedulerMetadata.filter(
      (meta) =>
        meta.jobId !== jobId &&
        !(meta.actionId === actionId && meta.activityId === activityId),
    );

    // Cập nhật lại schedulerMetadata
    await this.taskRepository.update(taskId, {
      schedulerMetadata: updatedSchedulerMetadata,
    });
  }
}

