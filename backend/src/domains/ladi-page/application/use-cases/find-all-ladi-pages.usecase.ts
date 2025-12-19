import { Inject, Injectable } from "@nestjs/common";
import {
  ILadiPageRepository,
  LADI_PAGE_REPOSITORY_TOKEN,
} from "../../domain/repositories/ladi-page.repository.interface";
import { GetLadiPageDto } from "../dto/get-ladi-page.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { LadiPageEntity } from "../../domain/entities/ladi-page.entity";

/**
 * Use case: Lấy tất cả LadiPages (không filter theo userId)
 * Dùng cho admin hoặc khi cần xem tất cả
 */
@Injectable()
export class FindAllLadiPagesUseCase {
  constructor(
    @Inject(LADI_PAGE_REPOSITORY_TOKEN)
    private readonly ladiPageRepository: ILadiPageRepository,
  ) {}

  async execute(dto: GetLadiPageDto): Promise<PaginatedResult<LadiPageEntity>> {
    const result = await this.ladiPageRepository.findAll({
      search: dto.search,
      isActive: dto.isActive,
      flowId: dto.flowId,
      approved: dto.approved, // Filter theo trạng thái đã phê duyệt
      needApprove: dto.needApprove, // Filter theo cần phê duyệt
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

