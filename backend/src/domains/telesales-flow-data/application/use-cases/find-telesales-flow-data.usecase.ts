import { Inject, Injectable } from "@nestjs/common";
import {
  ITelesalesFlowDataRepository,
  TELESALES_FLOW_DATA_REPOSITORY_TOKEN,
} from "../../domain/repositories/telesales-flow-data.repository.interface";
import { GetTelesalesFlowDataDto } from "../dto/get-telesales-flow-data.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesFlowDataEntity } from "../../domain/entities/telesales-flow-data.entity";

/**
 * Use case: Lấy danh sách TelesalesFlowData với phân trang và filter
 */
@Injectable()
export class FindTelesalesFlowDataUseCase {
  constructor(
    @Inject(TELESALES_FLOW_DATA_REPOSITORY_TOKEN)
    private readonly telesalesFlowDataRepository: ITelesalesFlowDataRepository,
  ) {}

  async execute(
    dto: GetTelesalesFlowDataDto,
    userId: string,
  ): Promise<PaginatedResult<TelesalesFlowDataEntity>> {
    const result = await this.telesalesFlowDataRepository.findAll({
      search: dto.search,
      isActive: dto.isActive,
      flowId: dto.flowId,
      approveStatus: dto.approveStatus,
      type: dto.type,
      userId,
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


