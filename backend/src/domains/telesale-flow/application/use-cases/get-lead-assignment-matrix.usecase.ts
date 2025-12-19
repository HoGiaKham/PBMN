import { Injectable, Inject } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, In } from "typeorm";
import { UserGroupRole } from "src/shared/enums/user-group.enums";
import { FlowUserMatrixGroupDto } from "../dto/lead-flow-user-matrix.dto";
import { ITelesalesFlowAssignmentRepository } from "../../domain/repositories/telesales-flow-assignment.repository.interface";
import { TelesalesFlowAssignmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesFlowAssignmentEntity } from "../../domain/entities/telesales-flow-assignment.entity";
import { TelesalesFlowAssignmentGroupEntity } from "../../domain/entities/telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentUserEntity } from "../../domain/entities/telesales-flow-assignment-user.entity";
import { UserGroupMemberEntity } from "../../../user-groups/domain/entities/user-group-member.entity";
import { UserGroupEntity } from "../../../user-groups/domain/entities/user-group.entity";

@Injectable()
export class GetLeadAssignmentMatrixUseCase {
  constructor(
    @Inject(TelesalesFlowAssignmentRepositoryToken)
    private readonly flowRepository: ITelesalesFlowAssignmentRepository,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
    @InjectRepository(TelesalesFlowAssignmentGroupEntity)
    private readonly flowGroupRepository: Repository<TelesalesFlowAssignmentGroupEntity>,
    @InjectRepository(TelesalesFlowAssignmentUserEntity)
    private readonly flowUserRepository: Repository<TelesalesFlowAssignmentUserEntity>,
  ) {}

  async execute(userId: string): Promise<FlowUserMatrixGroupDto[]> {
    const leadMemberships = await this.groupMemberRepository.find({
      where: { userId, role: In([UserGroupRole.LEAD, UserGroupRole.MANAGER]) },
      relations: ["group"],
    });

    if (!leadMemberships.length) {
      return [];
    }

    const leadGroupIds = leadMemberships.map(
      (membership) => membership.groupId,
    );
    const groupInfoMap = new Map<string, UserGroupEntity>();
    leadMemberships.forEach((membership) => {
      if (membership.group) {
        groupInfoMap.set(membership.groupId, membership.group);
      }
    });

    const groupMembers = await this.groupMemberRepository.find({
      where: { groupId: In(leadGroupIds) },
      relations: ["user"],
    });

    const membersByGroup = new Map<string, UserGroupMemberEntity[]>();
    groupMembers.forEach((member) => {
      if (!membersByGroup.has(member.groupId)) {
        membersByGroup.set(member.groupId, []);
      }
      membersByGroup.get(member.groupId)!.push(member);
    });

    const flowGroupLinks = await this.flowGroupRepository.find({
      where: { groupId: In(leadGroupIds) },
    });

    const flowIds = Array.from(
      new Set(flowGroupLinks.map((link) => link.flowId)),
    );
    // Get all flows and filter by flowIds
    const allFlows =
      flowIds.length > 0 ? await this.flowRepository.findAll() : [];
    const flows = allFlows.filter((f) => flowIds.includes(f.id));

    // Load assignedUserIds và user overrides từ TelesalesFlowAssignmentUserEntity
    const flowUserRecords = flowIds.length
      ? await this.flowUserRepository.find({
          where: { flowId: In(flowIds) },
          select: ["flowId", "userId", "isEnabled", "updatedAt"],
        })
      : [];

    const enabledUsersByFlowId = new Map<string, string[]>();
    const userOverridesByFlowId = new Map<
      string,
      Map<string, { isEnabled: boolean; updatedAt?: Date }>
    >();

    flowUserRecords.forEach((record) => {
      if (record.isEnabled) {
        if (!enabledUsersByFlowId.has(record.flowId)) {
          enabledUsersByFlowId.set(record.flowId, []);
        }
        enabledUsersByFlowId.get(record.flowId)!.push(record.userId);
      }

      if (!userOverridesByFlowId.has(record.flowId)) {
        userOverridesByFlowId.set(record.flowId, new Map());
      }
      userOverridesByFlowId.get(record.flowId)!.set(record.userId, {
        isEnabled: record.isEnabled,
        updatedAt: record.updatedAt,
      });
    });

    const flowMap = new Map<string, TelesalesFlowAssignmentEntity>();
    flows.forEach((flow) => {
      flow.assignedUserIds = enabledUsersByFlowId.get(flow.id) ?? [];
      flowMap.set(flow.id, flow);
    });

    return leadGroupIds.map((groupId) => {
      const groupMembersList = membersByGroup.get(groupId) ?? [];
      const linksForGroup = flowGroupLinks.filter(
        (link) => link.groupId === groupId,
      );

      const flowsForGroup = linksForGroup
        .map((link) => flowMap.get(link.flowId))
        .filter((flow): flow is TelesalesFlowAssignmentEntity => Boolean(flow));

      const groupMemberIds = new Set(
        groupMembersList.map((member) => member.userId),
      );
      const totalUserCount = groupMembersList.length;

      const flowDtos = flowsForGroup.map((flow) => {
        const assignedUserIds = flow.assignedUserIds ?? [];
        const groupAssignedUserIds = assignedUserIds.filter((userId) =>
          groupMemberIds.has(userId),
        );

        const overrideMap = userOverridesByFlowId.get(flow.id);
        const activeUserIds = groupAssignedUserIds.filter((userId) => {
          const override = overrideMap?.get(userId);
          return override?.isEnabled === true;
        });

        return {
          flowId: flow.id,
          flowName: flow.name,
          channelCount: flow.channels?.length ?? 0,
          activeUserCount: activeUserIds.length,
          totalUserCount,
        };
      });

      const userRows = groupMembersList.map((member) => {
        const cells = flowDtos.map((flowDto) => {
          const flow = flowMap.get(flowDto.flowId);
          const overrideMap = userOverridesByFlowId.get(flowDto.flowId);
          const override = overrideMap?.get(member.userId);

          const isAssigned =
            flow?.assignedUserIds?.includes(member.userId) ?? false;
          const included = isAssigned;
          const enabled = override?.isEnabled === true;

          return {
            flowId: flowDto.flowId,
            included,
            enabled,
            updatedAt: override?.updatedAt,
          };
        });

        return {
          userId: member.userId,
          fullName: member.user?.fullName,
          username: member.user?.username,
          cells,
        };
      });

      return {
        groupId,
        groupName: groupInfoMap.get(groupId)?.name ?? "Không xác định",
        flows: flowDtos,
        users: userRows,
      };
    });
  }
}
