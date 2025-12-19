import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { TelesalesFlowAssignmentUserEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment-user.entity";
import { TelesalesFlowAssignmentEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment.entity";
import { FindFlowByChannelIdUseCase } from "../../../telesale-flow/application/use-cases/find-flow-by-channel-id.usecase";
import { UserGroupMemberEntity } from "../../../user-groups/domain/entities/user-group-member.entity";
import { ResolveUserPoolDto } from "../dto/resolve-user-pool.dto";
import { ResolvedUserPool } from "../shared/types/assignment.types";
import { DetermineInitialStatusUseCase } from "./determine-initial-status.usecase";

@Injectable()
export class ResolveUserPoolUseCase {
  constructor(
    private readonly findFlowByChannelIdUseCase: FindFlowByChannelIdUseCase,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
    @InjectRepository(TelesalesFlowAssignmentEntity)
    private readonly flowRepository: Repository<TelesalesFlowAssignmentEntity>,
    @InjectRepository(TelesalesFlowAssignmentUserEntity)
    private readonly flowUserRepository: Repository<TelesalesFlowAssignmentUserEntity>,
    private readonly determineInitialStatus: DetermineInitialStatusUseCase,
  ) {}

  /**
   * Execute use case: Resolve user pool từ flowId hoặc channelId
   */
  async execute(dto: ResolveUserPoolDto): Promise<ResolvedUserPool> {
    const {
      flowId,
      channelId,
      isExistingCustomer = false,
      existingGroupUserId,
    } = dto;

    // ============================================
    // 1. TÌM FLOW TỪ FLOWID HOẶC CHANNELID
    // ============================================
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
      flow = await this.findFlowByChannelIdUseCase.execute(channelId);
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

    // ============================================
    // 2. XÁC ĐỊNH INITIAL STATUS
    // ============================================
    const initialStatusResult = await this.determineInitialStatus.execute({
      flowId: flow.id,
      isExistingCustomer,
    });

    // ============================================
    // 3. RESOLVE TARGET USER IDS VÀ ELIGIBLE GROUP IDS
    // ============================================
    let targetUserIds = flow.assignedUserIds ?? [];
    let eligibleGroupIds: string[] = [];

    // Nếu có groupTypes trong config, filter users theo groupTypes
    if (
      initialStatusResult?.groupTypes &&
      initialStatusResult.groupTypes.length > 0
    ) {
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

    // ============================================
    // 4. FILTER THEO EXISTING GROUP USER ID (NẾU CÓ)
    // ============================================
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

    // ============================================
    // 5. TRẢ VỀ KẾT QUẢ
    // ============================================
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
