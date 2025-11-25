import { Injectable, Inject } from "@nestjs/common";
import { TelesalesTaskLogRepositoryToken } from "src/shared/tokens/di.tokens";
import { ITelesalesTaskLogRepository } from "../../domain/repositories/telesales-task-log.repository.interface";
import { TelesalesActivityType } from "src/shared/enums/telesales.enums";

@Injectable()
export class CreateScheduledActionLogUseCase {
  constructor(
    @Inject(TelesalesTaskLogRepositoryToken)
    private readonly logRepository: ITelesalesTaskLogRepository,
  ) {}

  /**
   * Execute use case: Ghi log về việc scheduled action đã được thực hiện
   */
  async execute(
    taskId: string,
    userId: string | null | undefined,
    metadata: {
      actionId: string;
      activityId: string;
      fromStatusId: string;
      toStatusId: string;
      delayMs: number;
      executedAt: string;
    },
  ): Promise<void> {
    await this.logRepository.create({
      taskId,
      activityType: TelesalesActivityType.STATUS_TRANSITION,
      userId: userId || null,
      fromStatusId: metadata.fromStatusId,
      toStatusId: metadata.toStatusId,
      description: `Tự động chuyển trạng thái sau ${metadata.delayMs / 1000}s (scheduled action)`,
      isScheduler: true,
      metadata: {
        scheduledAction: {
          actionId: metadata.actionId,
          activityId: metadata.activityId,
          executedAt: metadata.executedAt,
        },
      },
    });
  }
}

