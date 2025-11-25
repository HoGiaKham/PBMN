import { Injectable, Inject } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { UserGroupMemberEntity } from "../../../user-groups/entities/user-group-member.entity";
import { TelesalesTaskStatusEntity } from "../../domain/entities/telesales-task-status.entity";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import {
  TelesalesTaskRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { UserGroupRole } from "src/shared/enums/user-group.enums";
import {
  TaskStatisticsResponseDto,
  TaskStatisticsByStatus,
} from "../dto/task-statistics-response.dto";

@Injectable()
export class GetTelesalesTaskStatisticsUseCase {
  constructor(
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
    @InjectRepository(TelesalesTaskStatusEntity)
    private readonly statusRepository: Repository<TelesalesTaskStatusEntity>,
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
  ) {}

  /**
   * Execute use case: Lấy thống kê số lượng task theo status
   */
  async execute(
    userId: string,
  ): Promise<TaskStatisticsResponseDto> {
    return this.getTaskStatistics(userId);
  }

  /**
   * Lấy thống kê số lượng task theo status
   * Trả về tất cả status với count (kể cả count = 0)
   */
  async getTaskStatistics(
    userId: string,
  ): Promise<TaskStatisticsResponseDto> {
    // 1. Lấy tất cả memberships của user trong các groups
    const userMemberships = await this.groupMemberRepository.find({
      where: { userId },
    });

    // 2. Phân loại groups theo role của user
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

    // 3. Lấy tất cả statuses (chỉ active)
    const allStatuses = await this.statusRepository.find({
      where: { isActive: true },
      order: { createdAt: "ASC" },
    });

    // 4. Count tasks theo từng status
    const statistics: TaskStatisticsByStatus[] = [];

    // Nếu user không thuộc group nào, fallback về logic cũ: chỉ đếm task của chính user
    const hasGroupMemberships =
      memberGroupIds.length > 0 || leaderGroupIds.length > 0;

    for (const status of allStatuses) {
      const counts = await this.taskRepository.countByStatus(
        status.id,
        // Không truyền assignedUserId khi có group filtering (group logic sẽ xử lý)
        undefined,
        // Group-based filtering
        memberGroupIds.length > 0 ? memberGroupIds : undefined,
        leaderGroupIds.length > 0 ? leaderGroupIds : undefined,
        hasGroupMemberships ? userId : undefined,
      );

      statistics.push({
        statusId: status.id,
        statusLabel: status.label,
        totalCount: counts.total,
        pendingInteractionCount: counts.pendingInteraction,
      });
    }

    return {
      statistics,
    };
  }
}

