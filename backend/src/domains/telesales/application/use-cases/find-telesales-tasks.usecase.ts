import { Inject, Injectable } from "@nestjs/common";
import { IUserRepository } from "src/domains/users/domain/repositories/user.repository.interface";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesFlowAssignmentRepositoryToken, TelesalesTaskRepositoryToken, UserRepositoryToken } from "src/shared/tokens/di.tokens";
import { PERMISSIONS } from "src/shared/value-objects/permission.contants";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { FindTelesalesTasksDto } from "../dto/find-telesales-tasks.dto";
import { ITelesalesFlowAssignmentRepository } from "../../../telesale-flow/domain/repositories/telesales-flow-assignment.repository.interface";
import { convertLocalDateTimeToUtcIso } from "src/common/helper/timezone.helper";

@Injectable()
export class FindTelesalesTasksUseCase {
  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
    @Inject(TelesalesFlowAssignmentRepositoryToken)
    private readonly flowAssignmentRepository: ITelesalesFlowAssignmentRepository,
  ) { }

  /**
   * Execute use case: Find tasks với các filter
   */
  async execute(
    userId: string,
    dto: FindTelesalesTasksDto,
    timezone: string,
  ): Promise<PaginatedResult<TelesalesTaskEntity>> {
    // Kiểm tra xem user có permission MAIN_TELESALE_TASK_UPDATE_FLOW không
    // Query: User -> Roles -> Permissions để tìm permission "main.telesale.task.update-flow"
    const isUpdateFlowPermission = await this.userRepository.hasPermission(
      userId,
      PERMISSIONS.MAIN_TELESALE_TASK_UPDATE_FLOW
    )

    // Lấy groups từ repository
    const { leaderGroupIds, memberGroupIds } =
      await this.flowAssignmentRepository.getUserGroupIdsForTelesales(
        userId,
        dto.groupId,
      );

    if (memberGroupIds.length === 0 && leaderGroupIds.length === 0) {
      return {
        data: [],
        total: 0,
        page: 1,
        limit: 20,
      };
    }

    // Convert từ Local datetime (với timezone) → UTC ISO string
    // Client đã xử lý startOfDay/endOfDay rồi, backend chỉ cần convert timezone
    const fromDateUtc = convertLocalDateTimeToUtcIso(dto.fromDate, timezone);
    const toDateUtc = convertLocalDateTimeToUtcIso(dto.toDate, timezone);

    // Nếu có group memberships, sử dụng logic mới với group filtering
    // Nếu không có, fallback về logic cũ với assignedUserId
    const result = await this.taskRepository.findAll({
      phone: dto.phone,
      customerName: dto.customerName,
      // status: dto.status,
      // statusId: dto.statusId,
      statusIds: dto.statusIds,
      assignedUserId: dto.assignedUserId,
      adsUserId: dto.adsUserId,
      sourceType: dto.sourceType,
      search: dto.search,
      page: dto.page,
      limit: dto.limit,
      // Group-based filtering
      memberGroupIds: memberGroupIds,
      leaderGroupIds: leaderGroupIds,
      userId: userId,
      // Filter theo flowId
      flowId: dto.flowId,
      // Filter theo thời gian (đã convert sang UTC)
      fromDate: fromDateUtc,
      toDate: toDateUtc,
      dateFilterType: dto.dateFilterType,
      // Filter theo ngày tạo đơn hàng (deprecated)
      orderFromDate: dto.orderFromDate,
      orderToDate: dto.orderToDate,
      // Filter theo có đơn hàng hay không
      hasOrder: dto.hasOrder,
      // Order by
      orderBy: dto.orderBy,
      orderDirection: dto.orderDirection,
      // Filter theo isPendingInteraction
      isPendingInteraction: dto.isPendingInteraction,
      // Filter theo tác nghiệp chưa được gán
      isUnassigned: dto.isUnassigned,
      isUpdateFlowPermission,
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}
