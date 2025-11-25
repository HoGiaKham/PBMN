import {
  Inject,
  Injectable,
} from "@nestjs/common";
import { ITelesalesTaskStatusRepository } from "../../domain/repositories/telesales-task-status.repository.interface";
import { TelesalesTaskStatusRepositoryToken } from "src/shared/tokens/di.tokens";
import { GetTelesalesTaskStatusDto } from "../dto/get-telesales-task-status.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesTaskStatusEntity } from "../../domain/entities/telesales-task-status.entity";

@Injectable()
export class FindTelesalesTaskStatusesUseCase {
  constructor(
    @Inject(TelesalesTaskStatusRepositoryToken)
    private readonly statusRepository: ITelesalesTaskStatusRepository,
  ) {}

  /**
   * Execute use case: Lấy danh sách status với phân trang và filter
   */
  async execute(
    dto: GetTelesalesTaskStatusDto,
  ): Promise<PaginatedResult<TelesalesTaskStatusEntity>> {
    const result = await this.statusRepository.findAll({
      isActive: dto.isActive,
      page: dto.page,
      limit: dto.limit,
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}

