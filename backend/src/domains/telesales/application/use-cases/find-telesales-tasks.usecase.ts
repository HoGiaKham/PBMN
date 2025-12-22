import { Injectable, Inject } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { TelesalesTaskRepositoryToken } from "src/shared/tokens/di.tokens";
import { SearchTelesalesTaskDto } from "../dto/search-telesales-task.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { TelesalesFlowAssignmentUserEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment-user.entity";
import { TelesalesFlowAssignmentGroupEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment-group.entity";
import { UserGroupType } from "src/shared/enums/user-group.enums";

@Injectable()
export class FindTelesalesTasksUseCase {
  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    @InjectRepository(TelesalesFlowAssignmentUserEntity)
    private readonly flowAssignmentUserRepository: Repository<TelesalesFlowAssignmentUserEntity>,
    @InjectRepository(TelesalesFlowAssignmentGroupEntity)
    private readonly flowAssignmentGroupRepository: Repository<TelesalesFlowAssignmentGroupEntity>,
  ) { }

  /**
   * Execute use case: Find tasks với các filter
   */
  async execute(
    userId: string,
    dto: SearchTelesalesTaskDto,
  ): Promise<PaginatedResult<TelesalesTaskEntity>> {
    // Logic mới: dựa hoàn toàn vào flow assignments để xác định groups
    const memberGroupIds = new Set<string>();
    const leaderGroupIds = new Set<string>();
    // Danh sách flow mà user tham gia
    const flowAssignmentUsers = await this.flowAssignmentUserRepository.find({
      where: { userId },
      select: ["id", "flowId", "canReceiveTasks", "canManageTasks"],
    });
    let hasMarketingGroup = false;
    // Danh sách group mà user tham gia
    if (flowAssignmentUsers.length > 0) {
      const flowIds = flowAssignmentUsers.map(
        (assignment) => assignment.flowId,
      );
      // Query với select chỉ field cần thiết để tránh load thừa dữ liệu
      const flowGroups = await this.flowAssignmentGroupRepository
        .createQueryBuilder("fg")
        .innerJoin("fg.group", "g")
        .select("fg.flowId", "flowId")
        .addSelect("fg.groupId", "groupId")
        .addSelect("g.type", "groupType")
        .where("fg.flowId IN (:...flowIds)", { flowIds })
        .getRawMany<{ flowId: string; groupId: string; groupType: UserGroupType }>();

      // Kiểm tra xem user có tham gia vào group marketing không
      hasMarketingGroup = flowGroups.some(
        (item) => item.groupType === UserGroupType.DIGITAL_MARKETING,
      );

      // Nếu user có group marketing, không cần filter theo group (lấy hết)
      if (!hasMarketingGroup) {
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
      // Nếu hasMarketingGroup = true, memberGroupIds và leaderGroupIds sẽ là empty
      // Repository sẽ không áp dụng group filtering
    } 

    // Nếu filter theo tác nghiệp chưa được gán, bỏ qua logic group filtering
    // Vì chỉ cần lấy các task có flowId, assignedUserId, groupUserId đều null
    if (dto.isUnassigned === true) {
      // Không cần check group memberships, chỉ cần query với isUnassigned filter
      return await this.taskRepository.findAll({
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
        flowId: dto.flowId,
        fromDate: dto.fromDate,
        toDate: dto.toDate,
        hasOrder: dto.hasOrder,
        orderBy: dto.orderBy,
        orderDirection: dto.orderDirection,
        isPendingInteraction: dto.isPendingInteraction,
        isUnassigned: dto.isUnassigned,
      });
    }

    if (!hasMarketingGroup && (memberGroupIds.size === 0 && leaderGroupIds.size === 0)) {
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
      // Filter theo thời gian tạo task
      fromDate: dto.fromDate,
      toDate: dto.toDate,
      // Filter theo có đơn hàng hay không
      hasOrder: dto.hasOrder,
      // Order by
      orderBy: dto.orderBy,
      orderDirection: dto.orderDirection,
      // Filter theo isPendingInteraction
      isPendingInteraction: dto.isPendingInteraction,
      // Filter theo tác nghiệp chưa được gán
      isUnassigned: dto.isUnassigned,
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}
