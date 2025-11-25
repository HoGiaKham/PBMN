import {
  Inject,
  Injectable,
} from "@nestjs/common";
import { ITelesalesTaskActionRepository } from "../../domain/repositories/telesales-task-action.repository.interface";
import { TelesalesTaskActionRepositoryToken } from "src/shared/tokens/di.tokens";
import { GetTelesalesTaskActionDto } from "../dto/get-telesales-task-action.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesTaskActionEntity } from "../../domain/entities/telesales-task-action.entity";

@Injectable()
export class FindTelesalesTaskActionsUseCase {
  constructor(
    @Inject(TelesalesTaskActionRepositoryToken)
    private readonly actionRepository: ITelesalesTaskActionRepository,
  ) {}

  /**
   * Execute use case: Lấy danh sách actions với phân trang
   */
  async execute(
    dto: GetTelesalesTaskActionDto,
  ): Promise<PaginatedResult<TelesalesTaskActionEntity>> {
    const result = await this.actionRepository.findAll({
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

