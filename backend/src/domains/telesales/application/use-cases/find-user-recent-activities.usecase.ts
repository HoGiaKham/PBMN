import { Inject, Injectable } from "@nestjs/common";
import { TelesalesTaskLogRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskLogEntity } from "../../domain/entities/telesales-task-log.entity";
import { ITelesalesTaskLogRepository } from "../../domain/repositories/telesales-task-log.repository.interface";

@Injectable()
export class FindUserRecentActivitiesUseCase {
  constructor(
    @Inject(TelesalesTaskLogRepositoryToken)
    private readonly logRepository: ITelesalesTaskLogRepository,
  ) {}

  /**
   * Execute use case: Lấy các hoạt động gần đây của user
   */
  async execute(
    userId: string,
    limit: number = 20,
  ): Promise<TelesalesTaskLogEntity[]> {
    return this.logRepository.findByUserId(userId, limit);
  }
}

