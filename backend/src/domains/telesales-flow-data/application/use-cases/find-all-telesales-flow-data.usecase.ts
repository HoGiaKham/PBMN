import { Inject, Injectable } from "@nestjs/common";
import {
  ITelesalesFlowDataRepository,
  TELESALES_FLOW_DATA_REPOSITORY_TOKEN,
} from "../../domain/repositories/telesales-flow-data.repository.interface";
import { GetTelesalesFlowDataDto } from "../dto/get-telesales-flow-data.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesFlowDataEntity } from "../../domain/entities/telesales-flow-data.entity";

/**
 * Use case: Lấy tất cả TelesalesFlowData (không filter theo userId)
 * Dùng cho admin hoặc khi cần xem tất cả
 */
@Injectable()
export class FindAllTelesalesFlowDataUseCase {
  constructor(
    @Inject(TELESALES_FLOW_DATA_REPOSITORY_TOKEN)
    private readonly telesalesFlowDataRepository: ITelesalesFlowDataRepository,
  ) {}

  async execute(dto: GetTelesalesFlowDataDto): Promise<PaginatedResult<TelesalesFlowDataEntity>> {
    const result = await this.telesalesFlowDataRepository.findAll({
      search: dto.search,
      isActive: dto.isActive,
      flowId: dto.flowId,
      approveStatus: dto.approveStatus,
      type: dto.type,
      // Không truyền userId để lấy tất cả (không filter theo user)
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


