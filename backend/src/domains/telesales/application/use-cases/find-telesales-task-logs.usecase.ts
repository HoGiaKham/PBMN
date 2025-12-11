import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  TelesalesTaskLogRepositoryToken,
  TelesalesTaskRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { TelesalesTaskLogEntity } from "../../domain/entities/telesales-task-log.entity";
import { ITelesalesTaskLogRepository } from "../../domain/repositories/telesales-task-log.repository.interface";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";

@Injectable()
export class FindTelesalesTaskLogsUseCase {
  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    @Inject(TelesalesTaskLogRepositoryToken)
    private readonly logRepository: ITelesalesTaskLogRepository,
  ) {}

  /**
   * Execute use case: Lấy logs của task
   */
  async execute(taskId: string): Promise<TelesalesTaskLogEntity[]> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new NotFoundException(`TelesalesTask with id ${taskId} not found`);
    }

    return this.logRepository.findByTaskId(taskId);
  }
}
