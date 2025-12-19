import { Inject, Injectable } from "@nestjs/common";
import {
  ILadiPageRepository,
  LADI_PAGE_REPOSITORY_TOKEN,
} from "../../domain/repositories/ladi-page.repository.interface";
import { GetLadiPageDto } from "../dto/get-ladi-page.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { LadiPageEntity } from "../../domain/entities/ladi-page.entity";

/**
 * Use case: Lấy danh sách LadiPages với phân trang và filter
 */
@Injectable()
export class FindLadiPagesUseCase {
  constructor(
    @Inject(LADI_PAGE_REPOSITORY_TOKEN)
    private readonly ladiPageRepository: ILadiPageRepository,
  ) {}

  async execute(
    dto: GetLadiPageDto,
    userId: string,
  ): Promise<PaginatedResult<LadiPageEntity>> {
    const result = await this.ladiPageRepository.findAll({
      search: dto.search,
      isActive: dto.isActive,
      flowId: dto.flowId,
      approved: dto.approved,
      needApprove: dto.needApprove,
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

