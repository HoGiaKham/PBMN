import { Injectable, Inject } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import {
  TelesalesTaskRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { SearchTelesalesTaskDto } from "../dto/search-telesales-task.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { UserGroupMemberEntity } from "../../../user-groups/entities/user-group-member.entity";
import { UserGroupRole } from "src/shared/enums/user-group.enums";

@Injectable()
export class FindTelesalesTasksUseCase {
  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
  ) {}

  /**
   * Execute use case: Find tasks với các filter
   */
  async execute(
    userId: string,
    dto: SearchTelesalesTaskDto,
  ): Promise<PaginatedResult<TelesalesTaskEntity>> {
    // Nếu có groupId trong filter, filter trực tiếp theo groupId và assignedUserId
    if (dto.groupId) {
      const result = await this.taskRepository.findAll({
        phone: dto.phone,
        customerName: dto.customerName,
        status: dto.status,
        statusId: dto.statusId,
        statusIds: dto.statusIds,
        assignedUserId: dto.assignedUserId, // Filter theo assignedUserId nếu có
        adsUserId: dto.adsUserId,
        sourceType: dto.sourceType,
        search: dto.search,
        page: dto.page,
        limit: dto.limit,
        // Filter theo groupId cụ thể (groupUserId trong entity)
        filterGroupId: dto.groupId,
        // Filter theo flowId
        flowId: dto.flowId,
        // Filter theo thời gian tạo task
        fromDate: dto.fromDate,
        toDate: dto.toDate,
        // Filter theo có đơn hàng hay không
        hasOrder: dto.hasOrder,
      });

      return {
        data: result.data,
        total: result.total,
        page: result.page,
        limit: result.limit,
      };
    }

    // Logic cũ: Lấy tất cả memberships của user trong các groups
    const userMemberships = await this.groupMemberRepository.find({
      where: { userId },
    });

    // Phân loại groups theo role của user
    const memberGroupIds: string[] = []; // Groups mà user chỉ là MEMBER
    const leaderGroupIds: string[] = []; // Groups mà user là LEADER hoặc MANAGER

    for (const membership of userMemberships) {
      if (membership.role === UserGroupRole.MEMBER) {
        memberGroupIds.push(membership.groupId);
      } else if (
        membership.role === UserGroupRole.LEAD ||
        membership.role === UserGroupRole.MANAGER
      ) {
        leaderGroupIds.push(membership.groupId);
      }
    }

    // Nếu user không thuộc group nào, fallback về logic cũ: chỉ lấy task của chính user
    const hasGroupMemberships =
      memberGroupIds.length > 0 || leaderGroupIds.length > 0;

    // Nếu có group memberships, sử dụng logic mới với group filtering
    // Nếu không có, fallback về logic cũ với assignedUserId
    const result = await this.taskRepository.findAll({
      phone: dto.phone,
      customerName: dto.customerName,
      status: dto.status,
      statusId: dto.statusId,
      statusIds: dto.statusIds,
      // Nếu có assignedUserId trong filter, ưu tiên filter theo assignedUserId
      assignedUserId: dto.assignedUserId || (hasGroupMemberships ? undefined : undefined),
      adsUserId: dto.adsUserId,
      sourceType: dto.sourceType,
      search: dto.search,
      page: dto.page,
      limit: dto.limit,
      // Group-based filtering
      memberGroupIds: memberGroupIds.length > 0 ? memberGroupIds : undefined,
      leaderGroupIds: leaderGroupIds.length > 0 ? leaderGroupIds : undefined,
      userId: hasGroupMemberships ? userId : undefined,
      // Filter theo flowId
      flowId: dto.flowId,
      // Filter theo thời gian tạo task
      fromDate: dto.fromDate,
      toDate: dto.toDate,
      // Filter theo có đơn hàng hay không
      hasOrder: dto.hasOrder,
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}

