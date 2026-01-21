import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { UserGroupRole, UserGroupType } from "src/shared/enums/user-group.enums";
import { In, Repository } from "typeorm";
import { UserGroupMemberEntity } from "../../../user-groups/domain/entities/user-group-member.entity";
import { TelesalesFlowAssignmentEntity } from "../entities/telesales-flow-assignment.entity";
import { TelesalesFlowAssignmentGroupEntity } from "../entities/telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentUserEntity } from "../entities/telesales-flow-assignment-user.entity";
import { ITelesalesFlowAssignmentRepository } from "./telesales-flow-assignment.repository.interface";

@Injectable()
export class TelesalesFlowAssignmentRepository
  implements ITelesalesFlowAssignmentRepository {
  constructor(
    @InjectRepository(TelesalesFlowAssignmentEntity)
    private readonly repository: Repository<TelesalesFlowAssignmentEntity>,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
    @InjectRepository(TelesalesFlowAssignmentUserEntity)
    private readonly flowAssignmentUserRepository: Repository<TelesalesFlowAssignmentUserEntity>,
    @InjectRepository(TelesalesFlowAssignmentGroupEntity)
    private readonly flowAssignmentGroupRepository: Repository<TelesalesFlowAssignmentGroupEntity>,
  ) { }

  async findAll(): Promise<TelesalesFlowAssignmentEntity[]> {
    return this.repository.find({
      order: { updatedAt: "DESC" },
      relations: ["channels", "channels.channel", "groups", "groups.group"],
      select: {
        id: true,
        name: true,
        description: true,
        isActive: true,
        assignedUserIds: true,
        initialStatusConfig: true,
        createdAt: true,
        updatedAt: true,
        channels: {
          id: true,
          flowId: true,
          channelId: true,
          channel: {
            id: true,
            providerName: true,
            providerId: true,
          },
        },
        groups: {
          id: true,
          flowId: true,
          groupId: true,
          group: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  async findAllWithGroupsAndMembers(userId?: string): Promise<TelesalesFlowAssignmentEntity[]> {
    const queryBuilder = this.repository
      .createQueryBuilder("flow")
      .select(["flow.id", "flow.name"])
      .orderBy("flow.updatedAt", "DESC");

    if (userId) {
      // Non-admin: chỉ lấy flows mà user tham gia thông qua groups
      queryBuilder
        .innerJoin("flow.groups", "flowGroups")
        .innerJoin("flowGroups.group", "group")
        .innerJoin("group.members", "userGroupMember", "userGroupMember.userId = :userId", { userId });
    }

    // Luôn load groups và group info
    if (userId) {
      queryBuilder.addSelect(["flowGroups.id", "flowGroups.flowId", "flowGroups.groupId"]);
    } else {
      queryBuilder.leftJoin("flow.groups", "flowGroups");
      queryBuilder.addSelect(["flowGroups.id", "flowGroups.flowId", "flowGroups.groupId"]);
    }

    // Join với group
    if (!userId) {
      queryBuilder.leftJoin("flowGroups.group", "group");
    }

    queryBuilder.addSelect([
      "group.id",
      "group.name",
      "group.type",
    ]);

    // Load members với logic LEAD vs MEMBER
    if (userId) {
      // Nếu có userId, filter members dựa trên role:
      // - LEAD/MANAGER: lấy tất cả members trong group
      // - MEMBER: chỉ lấy chính user đó
      queryBuilder
        .leftJoin("group.members", "groupMembers")
        .andWhere(
          `(
            -- User là LEAD/MANAGER trong group này: lấy tất cả members
            (userGroupMember.role IN ('lead', 'manager') AND groupMembers.groupId = group.id)
            OR
            -- User là MEMBER trong group này: chỉ lấy chính user đó
            (userGroupMember.role = 'member' AND groupMembers.userId = :userId)
          )`,
          { userId }
        );
    } else {
      // Admin: lấy tất cả members
      queryBuilder.leftJoin("group.members", "groupMembers");
    }

    queryBuilder.addSelect([
      "groupMembers.id",
      "groupMembers.groupId",
      "groupMembers.userId",
    ]);

    // Load user info cho members
    queryBuilder.leftJoin("groupMembers.user", "groupMemberUser");
    queryBuilder.addSelect([
      "groupMemberUser.id",
      "groupMemberUser.fullName",
    ]);

    return queryBuilder.getMany();
  }

  async findById(id: string): Promise<TelesalesFlowAssignmentEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ["channels", "channels.channel", "groups", "groups.group"],
      select: {
        id: true,
        sourceCode: true,
        name: true,
        description: true,
        isActive: true,
        assignedUserIds: true,
        initialStatusConfig: true,
        createdAt: true,
        updatedAt: true,
        channels: {
          id: true,
          flowId: true,
          channelId: true,
          channel: {
            id: true,
            providerName: true,
            providerId: true,
          },
        },
        groups: {
          id: true,
          flowId: true,
          groupId: true,
          group: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  async create(
    data: Partial<TelesalesFlowAssignmentEntity>,
  ): Promise<TelesalesFlowAssignmentEntity> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async update(
    id: string,
    data: Partial<TelesalesFlowAssignmentEntity>,
  ): Promise<TelesalesFlowAssignmentEntity> {
    await this.repository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`TelesalesFlowAssignment with id ${id} not found`);
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async findByChannelId(channelId: string): Promise<TelesalesFlowAssignmentEntity | null> {
    return this.repository.findOne({
      where: { channels: { channelId } },
    });
  }

  async findByProviderId(providerId: string): Promise<TelesalesFlowAssignmentEntity | null> {
    return this.repository.findOne({
      where: { channels: { channel: { providerId } } },
    });
  }

  async getUserGroupIdsForMarketing(
    userId: string,
  ): Promise<{
    leaderGroupIds: string[];
    memberGroupIds: string[];
    adsUserIds: string[];
  }> {
    // 1. Lấy groups của user hiện tại - chỉ lấy DIGITAL_MARKETING groups
    const memberships = await this.groupMemberRepository
      .createQueryBuilder("member")
      .innerJoin("member.group", "group")
      .where("member.userId = :userId", { userId })
      .andWhere("group.type = :type", { type: UserGroupType.DIGITAL_MARKETING })
      .select(["member.groupId", "member.role"])
      .getMany();

    const userGroups = memberships.map((m) => ({
      groupId: m.groupId,
      role: m.role,
    }));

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

    return {
      leaderGroupIds,
      memberGroupIds,
      adsUserIds,
    };
  }

  async getUserGroupIdsForTelesales(
    userId: string,
    groupId?: string,
  ): Promise<{
    leaderGroupIds: string[];
    memberGroupIds: string[];
  }> {
    const memberGroupIds = new Set<string>();
    const leaderGroupIds = new Set<string>();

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
        for (const gId of groups) {
          // Add vào leaderGroupIds nếu canManageTasks
          if (assignment.canManageTasks) {
            leaderGroupIds.add(gId);
          } else if (assignment.canReceiveTasks) {
            memberGroupIds.add(gId);
          }
        }
      }

      // Nếu DTO có truyền groupId => chỉ giữ các groupId khớp filter
      if (groupId) {
        const targetGroupId = groupId;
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

    return {
      leaderGroupIds: Array.from(leaderGroupIds),
      memberGroupIds: Array.from(memberGroupIds),
    };
  }
}
