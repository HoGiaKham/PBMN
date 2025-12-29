import { Injectable, Inject } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { TelesalesTaskRepositoryToken } from "src/shared/tokens/di.tokens";
import { FindTelesalesTasksDto } from "../dto/find-telesales-tasks.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { TelesalesFlowAssignmentUserEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment-user.entity";
import { TelesalesFlowAssignmentGroupEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment-group.entity";
import { UserGroupMemberEntity } from "../../../user-groups/domain/entities/user-group-member.entity";
import { User } from "../../../users/domain/entities/user.entity";
import { PERMISSIONS } from "src/shared/value-objects/permission.contants";

@Injectable()
export class FindTelesalesTasksUseCase {
  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    @InjectRepository(TelesalesFlowAssignmentUserEntity)
    private readonly flowAssignmentUserRepository: Repository<TelesalesFlowAssignmentUserEntity>,
    @InjectRepository(TelesalesFlowAssignmentGroupEntity)
    private readonly flowAssignmentGroupRepository: Repository<TelesalesFlowAssignmentGroupEntity>,
    @InjectRepository(UserGroupMemberEntity)
    private readonly userGroupMemberRepository: Repository<UserGroupMemberEntity>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) { }

  /**
   * Execute use case: Find tasks với các filter
   */
  async execute(
    userId: string,
    dto: FindTelesalesTasksDto,
  ): Promise<PaginatedResult<TelesalesTaskEntity>> {
    // Logic: dựa hoàn toàn vào flow assignments để xác định groups
    const memberGroupIds = new Set<string>();
    const leaderGroupIds = new Set<string>();

    // Kiểm tra xem user có permission MAIN_TELESALE_TASK_UPDATE_FLOW không
    // Query: User -> Roles -> Permissions để tìm permission "main.telesale.task.update-flow"
    const isUpdateFlowPermission = await this.userRepository
      .createQueryBuilder("user")
      .innerJoin("user.roles", "role")
      .innerJoin("role.permissions", "permission")
      .where("user.id = :userId", { userId })
      .andWhere("user.isActive = :isActive", { isActive: true })
      .andWhere("user.deletedAt IS NULL")
      .andWhere("permission.action = :permission", {
        permission: PERMISSIONS.MAIN_TELESALE_TASK_UPDATE_FLOW,
      })
      .getCount()
      .then((count) => count > 0);

    // Danh sách flow mà user tham gia
    const flowAssignmentUsers = await this.flowAssignmentUserRepository.find({
      where: { userId },
      select: ["id", "flowId", "canReceiveTasks", "canManageTasks"],
    });

    // Danh sách group mà user tham gia
    if (flowAssignmentUsers.length > 0) {
      const flowIds = flowAssignmentUsers.map(
        (assignment) => assignment.flowId,
      );
      // Query với select chỉ field cần thiết để tránh load thừa dữ liệu
      // Chỉ lấy các flowGroups mà user có thuộc về group đó
      const flowGroups = await this.flowAssignmentGroupRepository
        .createQueryBuilder("fg")
        .select("fg.flowId", "flowId")
        .addSelect("fg.groupId", "groupId")
        .where("fg.flowId IN (:...flowIds)", { flowIds })
        .andWhere(
          `EXISTS (
            SELECT 1 
            FROM user_group_member ugm 
            WHERE ugm.group_id = fg.groupId 
            AND ugm.user_id = :userId
          )`,
          { userId },
        )
        .getRawMany<{ flowId: string; groupId: string }>();

      const groupsByFlow = flowGroups.reduce<Record<string, string[]>>(
        (acc, item) => {
          if (!acc[item.flowId]) {
            acc[item.flowId] = [];
          }
          acc[item.flowId].push(item.groupId);
          return acc;
        },
        {},
      );

      for (const assignment of flowAssignmentUsers) {
        const groups = groupsByFlow[assignment.flowId] || [];
        for (const groupId of groups) {
          // Add vào leaderGroupIds nếu canManageTasks
          if (assignment.canManageTasks) {
            leaderGroupIds.add(groupId);
          } else if (assignment.canReceiveTasks) {
            memberGroupIds.add(groupId);
          }
        }
      }

      // Nếu DTO có truyền groupId => chỉ giữ các groupId khớp filter
      if (dto.groupId) {
        const targetGroupId = dto.groupId;
        const isMember = memberGroupIds.has(targetGroupId);
        const isLeader = leaderGroupIds.has(targetGroupId);
        memberGroupIds.clear();
        leaderGroupIds.clear();
        if (isMember) {
          memberGroupIds.add(targetGroupId);
        }
        if (isLeader) {
          leaderGroupIds.add(targetGroupId);
        }
      }
    }

    if (memberGroupIds.size === 0 && leaderGroupIds.size === 0) {
      return {
        data: [],
        total: 0,
        page: 1,
        limit: 20,
      };
    }

    // Nếu có group memberships, sử dụng logic mới với group filtering
    // Nếu không có, fallback về logic cũ với assignedUserId
    const result = await this.taskRepository.findAll({
      phone: dto.phone,
      customerName: dto.customerName,
      status: dto.status,
      statusId: dto.statusId,
      statusIds: dto.statusIds,
      assignedUserId: dto.assignedUserId,
      adsUserId: dto.adsUserId,
      sourceType: dto.sourceType,
      search: dto.search,
      page: dto.page,
      limit: dto.limit,
      // Group-based filtering
      memberGroupIds: Array.from(memberGroupIds),
      leaderGroupIds: Array.from(leaderGroupIds),
      userId: userId,
      // Filter theo flowId
      flowId: dto.flowId,
      // Filter theo thời gian
      fromDate: dto.fromDate,
      toDate: dto.toDate,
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
