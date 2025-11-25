import { Inject, Injectable } from "@nestjs/common";
import { TelesalesTaskActivityRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskActivityEntity } from "../../domain/entities/telesales-task-activity.entity";
import { ITelesalesTaskActivityRepository } from "../../domain/repositories/telesales-task-activity.repository.interface";

@Injectable()
export class FindTelesalesTaskActivitiesUseCase {
  constructor(
    @Inject(TelesalesTaskActivityRepositoryToken)
    private readonly activityRepository: ITelesalesTaskActivityRepository,
  ) {}

  /**
   * Execute use case: Lấy tất cả activities
   */
  async execute(): Promise<TelesalesTaskActivityEntity[]> {
    return this.activityRepository.findAll();
  }
}

