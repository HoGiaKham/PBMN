import { Injectable, Inject } from "@nestjs/common";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { TelesalesTaskRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";

@Injectable()
export class UpdateTelesalesTaskStatusBySchedulerUseCase {
  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
  ) {}

  /**
   * Execute use case: Update task status trực tiếp cho scheduler
   * Chỉ update statusId, actionId = null, isPendingInteraction = true
   */
  async execute(
    taskId: string,
    targetStatusId: string,
    userId?: string,
  ): Promise<TelesalesTaskEntity> {
    // Update trực tiếp: statusId = targetStatusId, actionId = null, isPendingInteraction = true
    const updatedTask = await this.taskRepository.update(taskId, {
      statusId: targetStatusId,
      actionId: null,
      isPendingInteraction: true,
      updatedBy: userId,
    });

    return updatedTask;
  }
}

