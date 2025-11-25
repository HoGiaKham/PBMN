import {
  Inject,
  Injectable,
} from "@nestjs/common";
import { ITelesalesTaskStatusRepository } from "../../domain/repositories/telesales-task-status.repository.interface";
import { TelesalesTaskStatusRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskStatusEntity } from "../../domain/entities/telesales-task-status.entity";

@Injectable()
export class FindTelesalesTaskStatusesWithoutPaginationUseCase {
  constructor(
    @Inject(TelesalesTaskStatusRepositoryToken)
    private readonly statusRepository: ITelesalesTaskStatusRepository,
  ) {}

  /**
   * Execute use case: Lấy tất cả status (không phân trang) - dùng cho dropdown
   */
  async execute(
    isActive?: boolean,
  ): Promise<TelesalesTaskStatusEntity[]> {
    const result = await this.statusRepository.findAll({
      isActive,
      page: 1,
      limit: 10000, // Lấy tất cả
    });
    return result.data;
  }
}

