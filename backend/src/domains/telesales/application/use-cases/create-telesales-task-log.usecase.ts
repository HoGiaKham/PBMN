import { Injectable, Inject } from "@nestjs/common";
import { TelesalesTaskLogRepositoryToken } from "src/shared/tokens/di.tokens";
import { ITelesalesTaskLogRepository } from "../../domain/repositories/telesales-task-log.repository.interface";
import { CreateTelesalesTaskLogDto } from "../dto/create-telesales-task-log.dto";

@Injectable()
export class CreateTelesalesTaskLogUseCase {
  constructor(
    @Inject(TelesalesTaskLogRepositoryToken)
    private readonly logRepository: ITelesalesTaskLogRepository,
  ) {}

  /**
   * Execute use case: Tạo log cho task
   */
  async execute(dto: CreateTelesalesTaskLogDto): Promise<void> {
    await this.logRepository.create({
      taskId: dto.taskId,
      activityType: dto.activityType,
      userId: dto.userId ?? null,
      fromStatusId: dto.fromStatusId ?? null,
      toStatusId: dto.toStatusId ?? null,
      description: dto.description ?? null,
      isScheduler: dto.isScheduler ?? false,
      metadata: dto.metadata ?? null,
    });
  }
}

