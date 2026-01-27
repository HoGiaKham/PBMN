import { Inject, Injectable } from "@nestjs/common";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesFlowAssignmentRepositoryToken, TelesalesTaskRepositoryToken, UserRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { FindTelesalesTasksDto } from "../dto/find-telesales-tasks.dto";
import { IUserRepository } from "src/domains/users/domain/repositories/user.repository.interface";
import { PERMISSIONS } from "src/shared/value-objects/permission.contants";
import { ITelesalesFlowAssignmentRepository } from "../../../telesale-flow/domain/repositories/telesales-flow-assignment.repository.interface";

@Injectable()
export class FindTelesalesTasksByMarketingUseCase {
  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
    @Inject(TelesalesFlowAssignmentRepositoryToken)
    private readonly flowAssignmentRepository: ITelesalesFlowAssignmentRepository,
  ) { }

  /**
   * Execute use case: Find tasks cho marketing page
   * Logic: Filter theo adsUserId dựa trên role (leader/member) của user trong groups
   */
  async execute(
    userId: string,
    dto: FindTelesalesTasksDto,
  ): Promise<PaginatedResult<TelesalesTaskEntity>> {

    const isUpdateFlowPermission = await this.userRepository.hasPermission(
      userId,
      PERMISSIONS.MAIN_TELESALE_TASK_MARKETING_UPDATE_FLOW
    )

    // Lấy groups và adsUserIds từ repository
    const { leaderGroupIds, memberGroupIds, adsUserIds } =
      await this.flowAssignmentRepository.getUserGroupIdsForMarketing(userId);

    // Nếu không có adsUserId nào, return empty
    if (adsUserIds.length === 0) {
      return {
        data: [],
        total: 0,
        page: 1,
        limit: dto.limit,
      };
    }

    // 4. Query tasks với filter theo adsUserIds (marketing mode)
    const result = await this.taskRepository.findAll({
      phone: dto.phone,
      customerName: dto.customerName,
      statusIds: dto.statusIds,
      assignedUserId: dto.assignedUserId,
      adsUserId: dto.adsUserId, // Nếu có filter từ DTO, sẽ được áp dụng thêm
      sourceType: dto.sourceType,
      search: dto.search,
      page: dto.page,
      limit: dto.limit,
      // Filter theo ngày tạo đơn hàng (deprecated)
      fromDate: dto.fromDate,
      toDate: dto.toDate,
      dateFilterType: dto.dateFilterType,
      // Filter theo flowId
      flowId: dto.flowId,
      // Filter theo có đơn hàng hay không
      hasOrder: dto.hasOrder,
      // Filter theo trạng thái đơn hàng
      orderStatus: dto.orderStatus,
      // Order by
      orderBy: dto.orderBy,
      orderDirection: dto.orderDirection,
      // Filter theo isPendingInteraction
      isPendingInteraction: dto.isPendingInteraction,
      // Filter theo tác nghiệp chưa được gán
      isUnassigned: dto.isUnassigned,
      isUpdateFlowPermission,
      // Group-based filtering
      adsUserIds: adsUserIds,
      leaderGroupIds: leaderGroupIds,
      memberGroupIds: memberGroupIds, 
      // Filter theo tác nghiệp chưa được gán adsUser
      isUnassignedAdsUser: dto.isUnassignedAdsUser,
      // Marketing mode: filter theo adsUserIds
      isMarketingMode: true,
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}

