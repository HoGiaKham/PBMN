import { Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { UserGroupRole, UserGroupType } from "src/shared/enums/user-group.enums";
import { TelesalesTaskRepositoryToken } from "src/shared/tokens/di.tokens";
import { TTL_DEFAULT } from "src/shared/value-objects/cache.constants";
import { In, Repository } from "typeorm";
import { UserGroupMemberEntity } from "../../../user-groups/domain/entities/user-group-member.entity";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { FindTelesalesTasksDto } from "../dto/find-telesales-tasks.dto";

@Injectable()
export class FindTelesalesTasksByMarketingUseCase {
  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
    private readonly cacheService: CacheService,
  ) { }

  /**
   * Execute use case: Find tasks cho marketing page
   * Logic: Filter theo adsUserId dựa trên role (leader/member) của user trong groups
   */
  async execute(
    userId: string,
    dto: FindTelesalesTasksDto,
  ): Promise<PaginatedResult<TelesalesTaskEntity>> {
    // 1. Lấy groups của user hiện tại - chỉ lấy DIGITAL_MARKETING groups (có cache)
    const cacheKey = `user_${userId}:groups:digital_marketing`;
    let userGroups: Array<{ groupId: string; role: UserGroupRole }> | null =
      (await this.cacheService.get(cacheKey)) ?? null;

    if (!userGroups) {
      const memberships = await this.groupMemberRepository
        .createQueryBuilder("member")
        .innerJoin("member.group", "group")
        .where("member.userId = :userId", { userId })
        .andWhere("group.type = :type", { type: UserGroupType.DIGITAL_MARKETING })
        .select(["member.groupId", "member.role"])
        .getMany();

      userGroups = memberships.map((m) => ({
        groupId: m.groupId,
        role: m.role,
      }));

      // Cache 1 tiếng
      await this.cacheService.set(cacheKey, userGroups, { ttlSeconds: TTL_DEFAULT, tags: [`user_${userId}`] });
    }

    if (userGroups.length === 0) {
      return {
        data: [],
        total: 0,
        page: 1,
        limit: 20,
      };
    }

    // 2. Phân loại groups: leader groups và member groups
    const leaderGroupIds: string[] = [];
    const memberGroupIds: string[] = [];

    for (const group of userGroups) {
      if (
        group.role === UserGroupRole.LEAD ||
        group.role === UserGroupRole.MANAGER
      ) {
        leaderGroupIds.push(group.groupId);
      } else if (group.role === UserGroupRole.MEMBER) {
        memberGroupIds.push(group.groupId);
      }
    }

    // 3. Lấy danh sách adsUserId cần filter
    // - Nếu là leader: lấy tất cả adsUserId thuộc groupId mà user là leader
    // - Nếu là member: chỉ lấy adsUserId = userId
    const adsUserIds: string[] = [];

    // Nếu có leader groups, lấy tất cả members trong các groups đó
    if (leaderGroupIds.length > 0) {
      const leaderGroupMembers = await this.groupMemberRepository.find({
        where: { groupId: In(leaderGroupIds) },
        select: ["userId"],
      });

      const leaderGroupMemberIds = Array.from(
        new Set(leaderGroupMembers.map((m) => m.userId)),
      );

      adsUserIds.push(...leaderGroupMemberIds);
    }

    // Nếu có member groups, chỉ thêm userId của chính user
    if (memberGroupIds.length > 0) {
      if (!adsUserIds.includes(userId)) {
        adsUserIds.push(userId);
      }
    }

    // Nếu không có adsUserId nào, return empty
    if (adsUserIds.length === 0) {
      return {
        data: [],
        total: 0,
        page: 1,
        limit: 20,
      };
    }

    // 4. Query tasks với filter theo adsUserIds (marketing mode)
    const result = await this.taskRepository.findAll({
      phone: dto.phone,
      customerName: dto.customerName,
      status: dto.status,
      statusId: dto.statusId,
      statusIds: dto.statusIds,
      assignedUserId: dto.assignedUserId,
      adsUserId: dto.adsUserId, // Nếu có filter từ DTO, sẽ được áp dụng thêm
      sourceType: dto.sourceType,
      search: dto.search,
      page: dto.page,
      limit: dto.limit,
      flowId: dto.flowId,
      fromDate: dto.fromDate,
      toDate: dto.toDate,
      orderFromDate: dto.orderFromDate,
      orderToDate: dto.orderToDate,
      hasOrder: dto.hasOrder,
      orderBy: dto.orderBy,
      orderDirection: dto.orderDirection,
      isPendingInteraction: dto.isPendingInteraction,
      // Marketing mode: filter theo adsUserIds
      isMarketingMode: true,
      adsUserIds: adsUserIds,
      leaderGroupIds: leaderGroupIds,
      memberGroupIds: memberGroupIds,
      isUnassigned: dto.isUnassigned,
      isUnassignedAdsUser: dto.isUnassignedAdsUser,
      isUpdateFlowPermission: false,
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}

