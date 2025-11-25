import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { UserGroupType } from "src/shared/enums/user-group.enums";
import { In, Repository } from "typeorm";
import { TelesalesFlowAssignmentUserEntity } from "../../../telesale-flow/entities/telesales-flow-assignment-user.entity";
import { TelesalesFlowAssignmentEntity } from "../../../telesale-flow/entities/telesales-flow-assignment.entity";
import { TelesalesFlowAssignmentService } from "../../../telesale-flow/telesales-flow-assignment.service";
import { UserGroupMemberEntity } from "../../../user-groups/entities/user-group-member.entity";

export interface InitialStatusResult {
  statusId: string;
  groupTypes?: UserGroupType[];
}

export interface ResolvedUserPool {
  targetUserIds: string[] | null;
  roundRobinKey: string | null;
  eligibleGroupIds: string[] | null;
  flow: TelesalesFlowAssignmentEntity | null;
  initialStatusResult: InitialStatusResult | null;
}

@Injectable()
export class AssignTelesalesTaskUseCase {
  constructor(
    private readonly channelAssignmentFlowService: TelesalesFlowAssignmentService,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
    @InjectRepository(TelesalesFlowAssignmentEntity)
    private readonly flowRepository: Repository<TelesalesFlowAssignmentEntity>,
    @InjectRepository(TelesalesFlowAssignmentUserEntity)
    private readonly flowUserRepository: Repository<TelesalesFlowAssignmentUserEntity>,
  ) { }

  /**
   * Execute use case: Xác định initial status từ flow config
   */
  async executeDetermineInitialStatus(
    flow: TelesalesFlowAssignmentEntity | null,
    isExistingCustomer: boolean,
  ): Promise<InitialStatusResult | null> {
    return this.determineInitialStatus(flow, isExistingCustomer);
  }

  /**
   * Execute use case: Resolve user pool từ flowId hoặc channelId
   */
  async executeResolveUserPool(
    options: {
      flowId?: string;
      channelId?: string;
      isExistingCustomer?: boolean;
      existingGroupUserId?: string | null;
    },
  ): Promise<ResolvedUserPool> {
    return this.resolveUserPool(options);
  }

  /**
   * Xác định initial status từ flow config
   */
  async determineInitialStatus(
    flow: TelesalesFlowAssignmentEntity | null,
    isExistingCustomer: boolean,
  ): Promise<InitialStatusResult | null> {
    const config = flow?.initialStatusConfig;
    if (config) {
      let statusItem: InitialStatusResult | null = null;

      if (isExistingCustomer && config.existingCustomer) {
        statusItem = {
          statusId: config.existingCustomer.statusId,
          groupTypes: config.existingCustomer.groupTypes,
        };
      } else if (!isExistingCustomer && config.newCustomer) {
        statusItem = {
          statusId: config.newCustomer.statusId,
          groupTypes: config.newCustomer.groupTypes,
        };
      } else if (config.default) {
        statusItem = {
          statusId: config.default.statusId,
          groupTypes: config.default.groupTypes,
        };
      }

      if (statusItem) {
        return statusItem;
      }
    }

    return null;
  }

  /**
   * Resolve user pool từ flowId hoặc channelId
   */
  async resolveUserPool(
    options: {
      flowId?: string;
      channelId?: string;
      isExistingCustomer?: boolean;
      existingGroupUserId?: string | null;
    },
  ): Promise<ResolvedUserPool> {
    const { flowId, channelId, isExistingCustomer = false, existingGroupUserId } = options;

    // Tìm flow từ flowId hoặc channelId
    let flow: TelesalesFlowAssignmentEntity | null = null;

    if (flowId) {
      // Nếu có flowId, load flow trực tiếp với relations cần thiết
      flow = await this.flowRepository.findOne({
        where: { id: flowId, isActive: true },
        relations: ["groups", "groups.group"],
      });

      // Load assignedUserIds từ TelesalesFlowAssignmentUserEntity (chỉ lấy enabled và canReceiveTasks)
      if (flow) {
        const enabledUsers = await this.flowUserRepository.find({
          where: { flowId: flow.id, isEnabled: true, canReceiveTasks: true },
          select: ["userId"],
        });
        flow.assignedUserIds = enabledUsers.map((u) => u.userId);
      }
    } else if (channelId) {
      // Nếu có channelId, tìm flow qua channelId
      flow = await this.channelAssignmentFlowService.findFlowByChannelId(channelId);
    }

    // Nếu không có flow, không có user pool để assign
    if (!flow) {
      return {
        targetUserIds: null,
        roundRobinKey: null,
        eligibleGroupIds: null,
        flow: null,
        initialStatusResult: null,
      };
    }

    // Xác định groupTypes từ initialStatusConfig
    const initialStatusResult = await this.executeDetermineInitialStatus(
      flow,
      isExistingCustomer,
    );

    let targetUserIds = flow.assignedUserIds ?? [];
    let eligibleGroupIds: string[] = [];

    // Nếu có groupTypes trong config, filter users theo groupTypes
    if (initialStatusResult?.groupTypes && initialStatusResult.groupTypes.length > 0) {
      const allowedGroupTypes = new Set(initialStatusResult.groupTypes);

      // Filter groups theo groupType
      eligibleGroupIds = (flow.groups ?? [])
        .filter((fg) => {
          const groupType = (fg.group as any)?.type;
          return groupType && allowedGroupTypes.has(groupType);
        })
        .map((fg) => fg.groupId);

      if (eligibleGroupIds.length > 0) {
        // Query users từ các groups thỏa điều kiện
        const groupMembers = await this.groupMemberRepository.find({
          where: { groupId: In(eligibleGroupIds) },
          select: ["userId", "groupId"],
        });

        const filteredUserIds = new Set<string>();
        groupMembers.forEach((member) => {
          if (member.userId) {
            filteredUserIds.add(member.userId);
          }
        });

        // Intersect với assignedUserIds của flow
        targetUserIds = targetUserIds.filter((id) => filteredUserIds.has(id));
      } else {
        // Không có group nào thỏa điều kiện, không có user nào
        targetUserIds = [];
      }
    } else {
      // Không có groupTypes filter, lấy tất cả groups từ flow
      eligibleGroupIds = (flow.groups ?? []).map((fg) => fg.groupId);
    }

    // Nếu task đã có groupUserId, chỉ chọn users thuộc group đó
    if (existingGroupUserId && eligibleGroupIds.includes(existingGroupUserId)) {
      const groupMembers = await this.groupMemberRepository.find({
        where: {
          groupId: existingGroupUserId,
          userId: In(targetUserIds),
        },
        select: ["userId"],
      });

      const userIdsInGroup = new Set(
        groupMembers.map((m) => m.userId).filter(Boolean),
      );
      targetUserIds = targetUserIds.filter((id) => userIdsInGroup.has(id));

      eligibleGroupIds = [existingGroupUserId]; // Chỉ giữ lại group hiện tại
    }

    // Chỉ trả về user pool nếu có ít nhất 1 user
    if (targetUserIds.length > 0) {
      return {
        targetUserIds,
        roundRobinKey: `telesales_task_assignment:${flow.id}`,
        eligibleGroupIds,
        flow,
        initialStatusResult,
      };
    }

    // Không có user nào trong pool, không thể assign
    return {
      targetUserIds: null,
      roundRobinKey: null,
      eligibleGroupIds: null,
      flow: null,
      initialStatusResult: null,
    };
  }
}

