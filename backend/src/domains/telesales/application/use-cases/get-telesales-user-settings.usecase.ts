import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, In } from "typeorm";
import { UserGroupMemberEntity } from "../../../user-groups/domain/entities/user-group-member.entity";
import { TelesalesFlowAssignmentGroupEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentProductEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment-product.entity";
import { TelesalesFlowAssignmentEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment.entity";
import { UserGroupEntity } from "../../../user-groups/domain/entities/user-group.entity";
import { TelesalesTaskStatusEntity } from "../../domain/entities/telesales-task-status.entity";
import { TelesalesTaskActivityEntity } from "../../domain/entities/telesales-task-activity.entity";
import { TelesalesUserSettingsResponseDto } from "../dto/telesales-user-settings-response.dto";
import { UserGroupRole } from "src/shared/enums/user-group.enums";
import { CacheService } from "src/infrastructure/cache/cache.service";

@Injectable()
export class GetTelesalesUserSettingsUseCase {
  private readonly settingsCacheTag = "telesales-user-settings";

  constructor(
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
    @InjectRepository(TelesalesFlowAssignmentGroupEntity)
    private readonly flowGroupRepository: Repository<TelesalesFlowAssignmentGroupEntity>,
    @InjectRepository(TelesalesFlowAssignmentProductEntity)
    private readonly flowProductRepository: Repository<TelesalesFlowAssignmentProductEntity>,
    @InjectRepository(TelesalesTaskStatusEntity)
    private readonly statusRepository: Repository<TelesalesTaskStatusEntity>,
    @InjectRepository(TelesalesTaskActivityEntity)
    private readonly activityEntityRepository: Repository<TelesalesTaskActivityEntity>,
    private readonly cacheService: CacheService,
  ) {}

  /**
   * Execute use case: Lấy settings cho user hiện tại
   * Lấy settings cho user hiện tại
   * Bao gồm: groups, flows, users trong groups (nếu user là lead), và activity mapping
   */
  async execute(userId: string): Promise<TelesalesUserSettingsResponseDto> {
    const cacheKey = `telesales:user-settings:${userId}`;

    return this.cacheService.getOrSet(
      cacheKey,
      async () => {
        // 1. Lấy tất cả groups mà user thuộc về
        const userMemberships = await this.groupMemberRepository.find({
          where: { userId },
          relations: ["group"],
        });

        // 8. Lấy tất cả statuses (chỉ active) - lấy trước để có thể return ngay nếu không có memberships
        const allStatusesForEarlyReturn = await this.statusRepository.find({
          where: { isActive: true },
          order: { createdAt: "ASC" },
        });

        const statusesDtoForEarlyReturn = allStatusesForEarlyReturn.map(
          (status) => ({
            id: status.id,
            code: status.code,
            label: status.label,
            description: status.description,
            isActive: status.isActive,
            metadata: status.metadata,
          }),
        );

        if (userMemberships.length === 0) {
          return {
            groups: [],
            flows: [],
            activitiesByStatus: {},
            statuses: statusesDtoForEarlyReturn,
          };
        }

        const userGroupIds = userMemberships.map((m) => m.groupId);
        // const userGroups = userMemberships
        //   .map((m) => m.group)
        //   .filter((g): g is UserGroupEntity => Boolean(g));

        // 2. Lấy các groups mà user là lead để lấy users trong group đó
        const leadMemberships = userMemberships.filter(
          (m) =>
            m.role === UserGroupRole.LEAD || m.role === UserGroupRole.MANAGER,
        );
        const leadGroupIds = leadMemberships.map((m) => m.groupId);

        // 3. Lấy users trong các lead groups
        const leadGroupMembers =
          leadGroupIds.length > 0
            ? await this.groupMemberRepository.find({
                where: { groupId: In(leadGroupIds) },
                relations: ["user"],
              })
            : [];

        // Group users by groupId
        const usersByGroupId = new Map<string, any[]>();
        leadGroupMembers.forEach((member) => {
          if (!usersByGroupId.has(member.groupId)) {
            usersByGroupId.set(member.groupId, []);
          }
          if (member.user) {
            usersByGroupId.get(member.groupId)!.push({
              userId: member.userId,
              fullName: member.user.fullName,
              username: member.user.username,
            });
          }
        });

        // 4. Build groups DTO
        // const groupsDto: TelesalesUserSettingsResponseDto["groups"] =
        //   userGroups.map((group) => ({
        //     groupId: group.id,
        //     groupName: group.name,
        //     groupType: group.type,
        //     users: leadGroupIds.includes(group.id)
        //       ? usersByGroupId.get(group.id) || []
        //       : [],
        //   }));

        // 5. Lấy các flows mà user thuộc về (qua groups)
        const flowGroups = await this.flowGroupRepository.find({
          where: { groupId: In(userGroupIds) },
          relations: ["flow", "group"],
        });

        // Group flows by flowId
        const flowsMap = new Map<
          string,
          {
            flow: TelesalesFlowAssignmentEntity;
            groups: UserGroupEntity[];
          }
        >();

        flowGroups.forEach((fg) => {
          if (!fg.flow || !fg.group) return;

          if (!flowsMap.has(fg.flowId)) {
            flowsMap.set(fg.flowId, {
              flow: fg.flow,
              groups: [],
            });
          }

          const entry = flowsMap.get(fg.flowId)!;
          if (!entry.groups.find((g) => g.id === fg.groupId)) {
            entry.groups.push(fg.group);
          }
        });

        // 6. Lấy products cho tất cả flows
        const flowIds = Array.from(flowsMap.keys());
        const flowProducts =
          flowIds.length > 0
            ? await this.flowProductRepository.find({
                where: { flowId: In(flowIds) },
                relations: ["product", "product.category"],
              })
            : [];

        // Group products by flowId
        const productsByFlowId = new Map<string, typeof flowProducts>();
        flowProducts.forEach((fp) => {
          if (!productsByFlowId.has(fp.flowId)) {
            productsByFlowId.set(fp.flowId, []);
          }
          productsByFlowId.get(fp.flowId)!.push(fp);
        });

        // 7. Build flows DTO với groups, users, products
        const flowsDto: TelesalesUserSettingsResponseDto["flows"] = Array.from(
          flowsMap.values(),
        ).map(({ flow, groups }) => {
          const groupsWithUsers = groups.map((group) => {
            const isLeadGroup = leadGroupIds.includes(group.id);
            return {
              groupId: group.id,
              groupName: group.name,
              groupType: group.type,
              users: isLeadGroup ? usersByGroupId.get(group.id) || [] : [],
            };
          });

          // Map products cho flow này
          const flowProductsList = productsByFlowId.get(flow.id) || [];
          const productsDto = flowProductsList.map((fp) => ({
            productId: fp.productId,
            productName: fp.product?.name || null,
            price: fp.product?.price || null,
            unit: fp.product?.unit || null,
            categoryName: fp.product?.category?.name || null,
          }));

          return {
            flowId: flow.id,
            flowName: flow.name,
            groups: groupsWithUsers,
            products: productsDto,
            flowData: [], // Empty array, will be loaded separately via API
          };
        });

        // 9. Lấy tất cả activities và map theo fromStatusId (chỉ lấy active và có đầy đủ toStatus, action)
        const allActivities = await this.activityEntityRepository.find({
          where: { isActive: true },
          relations: ["toStatus", "action"],
        });

        const activitiesByStatus: Record<
          string,
          TelesalesUserSettingsResponseDto["activitiesByStatus"][string]
        > = {};

        allActivities.forEach((activity) => {
          // Chỉ lấy activities có đầy đủ toStatus và action
          if (!activity.toStatus || !activity.action) {
            return;
          }

          const statusKey = activity.fromStatusId ?? "null";
          if (!activitiesByStatus[statusKey]) {
            activitiesByStatus[statusKey] = [];
          }

          activitiesByStatus[statusKey].push({
            id: activity.id,
            actionId: activity.actionId,
            toStatusId: activity.toStatusId,
            action: {
              id: activity.action.id,
              label: activity.action.label,
            },
            toStatus: {
              id: activity.toStatus.id,
              label: activity.toStatus.label,
            },
            metadata: activity.metadata,
          });
        });

        // 8. Lấy tất cả statuses (chỉ active)
        const allStatuses = await this.statusRepository.find({
          where: { isActive: true },
          order: { createdAt: "ASC" },
        });

        const statusesDto = allStatuses.map((status) => ({
          id: status.id,
          code: status.code,
          label: status.label,
          description: status.description,
          isActive: status.isActive,
          metadata: status.metadata,
        }));

        return {
          flows: flowsDto,
          activitiesByStatus,
          statuses: statusesDto,
        };
      },
      {
        ttlSeconds: 5 * 60, // 5 phút
        tags: [this.settingsCacheTag],
      },
    );
  }
}
