import { Inject, Injectable } from "@nestjs/common";
import { TelesalesActivityType } from "src/shared/enums/telesales.enums";
import { TelesalesTaskLogRepositoryToken } from "src/shared/tokens/di.tokens";
import { ITelesalesTaskLogRepository } from "../../domain/repositories/telesales-task-log.repository.interface";
import { CreateScheduledActionLogMetadataDto } from "../dto/create-scheduled-action-log.dto";
import {
  TelesalesTaskLogMessage,
  formatLogMessage,
} from "../shared/constants/telesales-task-log-messages.constants";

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
    metadata: CreateScheduledActionLogMetadataDto,
  ): Promise<void> {
    const delaySeconds = Math.round(metadata.delayMs / 1000);
    const description = formatLogMessage(
      TelesalesTaskLogMessage.SCHEDULED_ACTION_AUTO_TRANSITION,
      { delaySeconds },
    );

    await this.logRepository.create({
      taskId,
      activityType: TelesalesActivityType.STATUS_TRANSITION,
      userId: userId || null,
      fromStatusId: metadata.fromStatusId,
      toStatusId: metadata.toStatusId,
      description,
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
