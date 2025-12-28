import { Inject, Injectable } from "@nestjs/common";
import { TelesalesTaskActivityRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskActivityEntity } from "../../domain/entities/telesales-task-activity.entity";
import { ITelesalesTaskActivityRepository } from "../../domain/repositories/telesales-task-activity.repository.interface";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { GetTelesalesTaskActivityDto } from "../dto/get-telesales-task-activity.dto";

@Injectable()
export class FindTelesalesTaskActivitiesUseCase {
  constructor(
    @Inject(TelesalesTaskActivityRepositoryToken)
    private readonly activityRepository: ITelesalesTaskActivityRepository,
  ) {}

  /**
   * Execute use case: Lấy danh sách activities với phân trang
   */
  async execute(
    dto: GetTelesalesTaskActivityDto,
  ): Promise<PaginatedResult<TelesalesTaskActivityEntity>> {
    return this.activityRepository.findAll({
      page: dto.page,
      limit: dto.limit,
      isActive: dto.isActive,
      fromStatusId: dto.fromStatusId,
      toStatusId: dto.toStatusId,
      actionId: dto.actionId,
    });
  }
}
