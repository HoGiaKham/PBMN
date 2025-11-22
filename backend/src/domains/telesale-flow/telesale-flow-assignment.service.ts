import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository, InjectDataSource } from "@nestjs/typeorm";
import { DataSource, In, Repository } from "typeorm";
import { TelesalesFlowAssignmentEntity } from "./entities/telesales-flow-assignment.entity";
import { TelesalesFlowAssignmentChannelEntity } from "./entities/telesales-flow-assignment-channel.entity";
import { TelesalesFlowAssignmentGroupEntity } from "./entities/telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentUserEntity } from "./entities/telesales-flow-assignment-user.entity";
import { CreateTelesalesFlowAssignmentDto } from "./dto/create-telesales-flow-assignment.dto";
import { UpdateTelesalesFlowAssignmentDto } from "./dto/update-telesales-flow-assignment.dto";
import {
  AssignmentFlowChannelOption,
  AssignmentFlowUserDto,
  TelesalesFlowAssignmentDetailDto,
  TelesalesFlowAssignmentSummaryDto,
} from "./dto/telesales-flow-assignment-response.dto";
import { FlowUserMatrixGroupDto } from "./dto/lead-flow-user-matrix.dto";
import { UserGroupRole } from "src/shared/enums/user-group.enums";
import { Channel } from "../channels/entities/channel.entity";
import { UserGroupEntity } from "../user-groups/entities/user-group.entity";
import { UserGroupMemberEntity } from "../user-groups/entities/user-group-member.entity";
import { User } from "../users/entities/user.entity";
import { ResolveTelesalesFlowUsersDto } from "./dto/resolve-telesales-flow-users.dto";

@Injectable()
export class TelesalesFlowAssignmentService {
  private readonly logger = new Logger(TelesalesFlowAssignmentService.name);

  constructor(
    @InjectRepository(TelesalesFlowAssignmentEntity)
    private readonly flowRepository: Repository<TelesalesFlowAssignmentEntity>,
    @InjectRepository(TelesalesFlowAssignmentChannelEntity)
    private readonly flowChannelRepository: Repository<TelesalesFlowAssignmentChannelEntity>,
    @InjectRepository(TelesalesFlowAssignmentGroupEntity)
    private readonly flowGroupRepository: Repository<TelesalesFlowAssignmentGroupEntity>,
    @InjectRepository(TelesalesFlowAssignmentUserEntity)
    private readonly flowUserRepository: Repository<TelesalesFlowAssignmentUserEntity>,
    @InjectRepository(Channel)
    private readonly channelRepository: Repository<Channel>,
    @InjectRepository(UserGroupEntity)
    private readonly groupRepository: Repository<UserGroupEntity>,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) { }

  async findAll(): Promise<TelesalesFlowAssignmentSummaryDto[]> {
    const flows = await this.flowRepository.find({
      order: { updatedAt: "DESC" },
      relations: [
        "channels",
        "channels.channel",
        "groups",
        "groups.group",
      ],
    });

    const overridesMap = await this.loadFlowUserOverrides(
      flows.map((flow) => flow.id),
    );

    return flows.map((flow) => {
      const overrides = overridesMap.get(flow.id);
      this.applyUserOverrides(flow, overrides ?? new Map());
      return this.mapFlowToSummary(flow);
    });
  }

  async findOne(id: string): Promise<TelesalesFlowAssignmentDetailDto> {
    const flow = await this.flowRepository.findOne({
      where: { id },
      relations: [
        "channels",
        "channels.channel",
        "groups",
        "groups.group",
      ],
    });

    if (!flow) {
      throw new NotFoundException(
        `Không tìm thấy cấu hình luồng phân phối với id ${id}`,
      );
    }

    const overrides = await this.flowUserRepository.find({
      where: { flowId: id },
    });
    this.applyUserOverrides(flow, this.buildOverrideMap(overrides));

    return this.mapFlowToSummary(flow);
  }

  async create(
    userId: string,
    dto: CreateTelesalesFlowAssignmentDto,
  ): Promise<TelesalesFlowAssignmentDetailDto> {
    return this.dataSource.transaction(async (manager) => {
      const flowRepo = manager.getRepository(TelesalesFlowAssignmentEntity);
      const flowChannelRepo =
        manager.getRepository(TelesalesFlowAssignmentChannelEntity);
      const flowGroupRepo =
        manager.getRepository(TelesalesFlowAssignmentGroupEntity);

      await this.assertChannelsAvailability(dto.channelIds);
      const groups = await this.loadGroups(dto.groupIds);

      if (groups.length !== dto.groupIds.length) {
        throw new NotFoundException(
          "Một hoặc nhiều nhóm được chọn không tồn tại",
        );
      }

      const availableUserIds = await this.getAvailableUserIds(dto.groupIds);
      if (availableUserIds.length === 0) {
        throw new BadRequestException(
          "Các nhóm đã chọn không có thành viên nào để phân phối công việc",
        );
      }

      const finalAssignedUserIds = this.pickAssignedUsers(
        dto.assignedUserIds,
        availableUserIds,
      );

      const flow = flowRepo.create({
        name: dto.name,
        description: dto.description,
        accountId: dto.accountId,
        isActive: dto.isActive ?? true,
        assignedUserIds: finalAssignedUserIds,
        metadata: {
          groupIds: dto.groupIds,
          channelIds: dto.channelIds,
          createdBy: userId,
        },
        initialStatusConfig: dto.initialStatusConfig ?? null,
      });

      const savedFlow = await flowRepo.save(flow);

      const channelEntities = dto.channelIds.map((channelId) =>
        flowChannelRepo.create({
          flowId: savedFlow.id,
          channelId,
        }),
      );
      await flowChannelRepo.save(channelEntities);

      const groupEntities = dto.groupIds.map((groupId) =>
        flowGroupRepo.create({
          flowId: savedFlow.id,
          groupId,
        }),
      );
      await flowGroupRepo.save(groupEntities);

      // Reload entity với relations trong transaction thay vì gọi findOne (sử dụng repository chính)
      const flowWithRelations = await flowRepo.findOne({
        where: { id: savedFlow.id },
        relations: [
          "channels",
          "channels.channel",
          "groups",
          "groups.group",
        ],
      });

      if (!flowWithRelations) {
        throw new NotFoundException(
          `Không tìm thấy cấu hình luồng phân phối vừa tạo với id ${savedFlow.id}`,
        );
      }

      this.applyUserOverrides(flowWithRelations, new Map());

      return this.mapFlowToSummary(flowWithRelations);
    });
  }

  async update(
    id: string,
    dto: UpdateTelesalesFlowAssignmentDto,
    userId: string,
  ): Promise<TelesalesFlowAssignmentDetailDto> {
    return this.dataSource.transaction(async (manager) => {
      const flowRepo = manager.getRepository(TelesalesFlowAssignmentEntity);
      const flowChannelRepo =
        manager.getRepository(TelesalesFlowAssignmentChannelEntity);
      const flowGroupRepo =
        manager.getRepository(TelesalesFlowAssignmentGroupEntity);

      const existingFlow = await flowRepo.findOne({
        where: { id },
        relations: ["channels", "groups"],
      });

      if (!existingFlow) {
        throw new NotFoundException(
          `Không tìm thấy cấu hình luồng phân phối với id ${id}`,
        );
      }

      const nextChannelIds = dto.channelIds ?? existingFlow.channels.map(
        (item) => item.channelId,
      );
      const nextGroupIds = dto.groupIds ?? existingFlow.groups.map(
        (item) => item.groupId,
      );

      await this.assertChannelsAvailability(nextChannelIds, id);

      if (nextGroupIds.length === 0) {
        throw new BadRequestException(
          "Cấu hình cần ít nhất một nhóm để phân phối công việc",
        );
      }

      const availableUserIds = await this.getAvailableUserIds(nextGroupIds);
      if (availableUserIds.length === 0) {
        throw new BadRequestException(
          "Các nhóm đã chọn không có thành viên nào để phân phối công việc",
        );
      }

      const finalAssignedUserIds = this.pickAssignedUsers(
        dto.assignedUserIds ?? existingFlow.assignedUserIds,
        availableUserIds,
      );

      const nextMetadata: Record<string, any> = {
        ...(existingFlow.metadata ?? {}),
        groupIds: nextGroupIds,
        channelIds: nextChannelIds,
        updatedBy: userId,
      };

      await flowRepo.update(id, {
        name: dto.name ?? existingFlow.name,
        description: dto.description ?? existingFlow.description,
        accountId: dto.accountId ?? existingFlow.accountId,
        isActive:
          dto.isActive !== undefined ? dto.isActive : existingFlow.isActive,
        assignedUserIds: finalAssignedUserIds,
        metadata: nextMetadata,
        initialStatusConfig:
          dto.initialStatusConfig !== undefined
            ? dto.initialStatusConfig
            : existingFlow.initialStatusConfig ?? null,
      });

      if (dto.channelIds) {
        await flowChannelRepo.delete({ flowId: id });
        const newChannels = dto.channelIds.map((channelId) =>
          flowChannelRepo.create({
            flowId: id,
            channelId,
          }),
        );
        await flowChannelRepo.save(newChannels);
      }

      if (dto.groupIds) {
        await flowGroupRepo.delete({ flowId: id });
        const newGroups = dto.groupIds.map((groupId) =>
          flowGroupRepo.create({
            flowId: id,
            groupId,
          }),
        );
        await flowGroupRepo.save(newGroups);
      }

      // Reload entity với relations trong transaction thay vì gọi findOne (sử dụng repository chính)
      const flowWithRelations = await flowRepo.findOne({
        where: { id },
        relations: [
          "channels",
          "channels.channel",
          "groups",
          "groups.group",
        ],
      });

      if (!flowWithRelations) {
        throw new NotFoundException(
          `Không tìm thấy cấu hình luồng phân phối vừa cập nhật với id ${id}`,
        );
      }
      const overrides = await manager
        .getRepository(TelesalesFlowAssignmentUserEntity)
        .find({ where: { flowId: id } });
      this.applyUserOverrides(
        flowWithRelations,
        this.buildOverrideMap(overrides),
      );

      return this.mapFlowToSummary(flowWithRelations);
    });
  }

  async remove(id: string): Promise<void> {
    const flow = await this.flowRepository.findOne({ where: { id } });
    if (!flow) {
      throw new NotFoundException(
        `Không tìm thấy cấu hình luồng phân phối với id ${id}`,
      );
    }
    await this.flowRepository.delete(id);
  }

  async resolveUsers(
    dto: ResolveTelesalesFlowUsersDto,
  ): Promise<AssignmentFlowUserDto[]> {
    const snapshot = await this.buildUserSnapshot(dto.groupIds);
    return snapshot.map((item) => ({
      ...item,
    }));
  }

  async findFlowByChannelId(
    channelId: string,
  ): Promise<TelesalesFlowAssignmentEntity | null> {
    const flowChannel = await this.flowChannelRepository
      .createQueryBuilder("fc")
      .leftJoinAndSelect("fc.flow", "flow")
      .where("fc.channelId = :channelId", { channelId })
      .andWhere("flow.isActive = :isActive", { isActive: true })
      .getOne();

    if (!flowChannel?.flow) {
      return null;
    }

    const overrides = await this.flowUserRepository.find({
      where: { flowId: flowChannel.flow.id },
    });
    this.applyUserOverrides(
      flowChannel.flow,
      this.buildOverrideMap(overrides),
    );

    return flowChannel.flow;
  }

  async getAssignableChannels(): Promise<AssignmentFlowChannelOption[]> {
    const channels = await this.channelRepository
      .createQueryBuilder("channel")
      .leftJoinAndMapOne(
        "channel.flowChannel",
        TelesalesFlowAssignmentChannelEntity,
        "flowChannel",
        "channel.id = flowChannel.channelId",
      )
      .leftJoinAndMapOne(
        "flowChannel.flow",
        TelesalesFlowAssignmentEntity,
        "flow",
        "flowChannel.flowId = flow.id",
      )
      .orderBy("channel.providerName", "ASC")
      .getMany();

    return channels.map((channel) => {
      const flowChannel = (channel as any).flowChannel as
        | TelesalesFlowAssignmentChannelEntity
        | undefined;
      const flow = flowChannel?.flow;

      return {
        channelId: channel.id,
        providerName: channel.providerName,
        providerId: channel.providerId,
        assignedFlowId: flow?.id,
        assignedFlowName: flow?.name,
      };
    });
  }

  async getLeadAssignmentMatrix(
    userId: string,
  ): Promise<FlowUserMatrixGroupDto[]> {
    const leadMemberships = await this.groupMemberRepository.find({
      where: { userId, role: UserGroupRole.LEAD },
      relations: ["group"],
    });

    if (!leadMemberships.length) {
      return [];
    }

    const leadGroupIds = leadMemberships.map((membership) => membership.groupId);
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

    const flowIds = Array.from(new Set(flowGroupLinks.map((link) => link.flowId)));
    const flows = flowIds.length
      ? await this.flowRepository.find({
        where: { id: In(flowIds) },
        relations: ["channels"],
      })
      : [];

    const overridesMap = await this.loadFlowUserOverrides(flowIds);

    const flowMap = new Map<string, TelesalesFlowAssignmentEntity>();
    flows.forEach((flow) => {
      const overrideMap = overridesMap.get(flow.id);
      this.applyUserOverrides(flow, overrideMap);
      flowMap.set(flow.id, flow);
    });

    return leadGroupIds.map((groupId) => {
      const groupMembersList = membersByGroup.get(groupId) ?? [];
      const linksForGroup = flowGroupLinks.filter(
        (link) => link.groupId === groupId,
      );

      const flowsForGroup = linksForGroup
        .map((link) => flowMap.get(link.flowId))
        .filter(
          (flow): flow is TelesalesFlowAssignmentEntity => Boolean(flow),
        );

      const groupMemberIds = new Set(groupMembersList.map((member) => member.userId));
      const totalUserCount = groupMembersList.length;

      const flowDtos = flowsForGroup.map((flow) => {
        // Tính số user đã được chọn tham gia flow (có trong assignedUserIds)
        const assignedUserIds = flow.assignedUserIds ?? [];
        const groupAssignedUserIds = assignedUserIds.filter((userId) =>
          groupMemberIds.has(userId),
        );

        // Tính số user đang enabled (không có override với isEnabled = false)
        const overrideMap = overridesMap.get(flow.id);
        const activeUserIds = groupAssignedUserIds.filter((userId) => {
          const override = overrideMap?.get(userId);
          // Nếu có override, kiểm tra isEnabled, nếu không có override thì mặc định enabled
          return override ? override.isEnabled : true;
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
          const overrideMap = overridesMap.get(flowDto.flowId);
          const override = overrideMap?.get(member.userId);

          // Kiểm tra user có trong assignedUserIds của flow không (đã được check trong editor)
          const isAssigned = flow?.assignedUserIds?.includes(member.userId) ?? false;

          // included = user đã được chọn tham gia flow
          const included = isAssigned;

          // enabled: nếu đã được chọn (included), kiểm tra override, nếu không có override thì mặc định true
          // Nếu chưa được chọn (included = false), thì enabled = false
          let enabled = false;
          if (included) {
            if (override) {
              enabled = override.isEnabled;
            } else {
              // Mặc định true khi được chọn nhưng chưa có override
              enabled = true;
            }
          }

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

  async updateFlowUserAssignment(
    flowId: string,
    targetUserId: string,
    actorId: string,
    enabled: boolean,
  ): Promise<{ flowId: string; userId: string; enabled: boolean }> {
    const flow = await this.flowRepository.findOne({
      where: { id: flowId },
      relations: ["groups"],
    });

    if (!flow) {
      throw new NotFoundException(
        `Không tìm thấy cấu hình luồng phân phối với id ${flowId}`,
      );
    }

    const flowGroupIds = flow.groups?.map((group) => group.groupId) ?? [];
    if (!flowGroupIds.length) {
      throw new BadRequestException(
        "Cấu hình này chưa gắn nhóm nào để quản lý người dùng",
      );
    }

    const leadGroups = await this.groupMemberRepository.find({
      where: {
        userId: actorId,
        role: In([UserGroupRole.LEAD, UserGroupRole.MANAGER]),
        groupId: In(flowGroupIds),
      },
    });

    if (!leadGroups.length) {
      throw new ForbiddenException(
        "Bạn không có quyền cập nhật cấu hình người dùng cho workflow này",
      );
    }

    const leadGroupIds = leadGroups.map((group) => group.groupId);
    const targetMembership = await this.groupMemberRepository.findOne({
      where: { userId: targetUserId, groupId: In(leadGroupIds) },
    });

    if (!targetMembership) {
      throw new ForbiddenException(
        "Người dùng không thuộc nhóm bạn quản lý trong workflow này",
      );
    }

    let record = await this.flowUserRepository.findOne({
      where: { flowId, userId: targetUserId },
    });

    if (!record) {
      record = this.flowUserRepository.create({
        flowId,
        userId: targetUserId,
      });
    }

    record.isEnabled = enabled;
    record.updatedBy = actorId;

    await this.flowUserRepository.save(record);

    // Cập nhật assignedUserIds của flow
    // Nếu enabled = true, đảm bảo user có trong assignedUserIds
    // Nếu enabled = false, vẫn giữ trong assignedUserIds (override sẽ làm cho user không nhận task)
    const currentAssignedIds = flow.assignedUserIds ?? [];
    if (enabled && !currentAssignedIds.includes(targetUserId)) {
      // Thêm user vào assignedUserIds nếu chưa có
      await this.flowRepository.update(flowId, {
        assignedUserIds: [...currentAssignedIds, targetUserId],
      });
    }
    // Nếu enabled = false, không cần remove khỏi assignedUserIds
    // vì applyUserOverrides sẽ tự động loại bỏ khi filter

    return { flowId, userId: targetUserId, enabled };
  }

  private mapFlowToSummary(
    flow: TelesalesFlowAssignmentEntity,
  ): TelesalesFlowAssignmentSummaryDto {
    const channels = flow.channels ?? [];
    const groups = flow.groups ?? [];

    return {
      id: flow.id,
      name: flow.name,
      description: flow.description,
      isActive: flow.isActive,
      assignedUserIds: flow.assignedUserIds ?? [],
      channelCount: channels.length,
      groupCount: groups.length,
      userCount: flow.assignedUserIds?.length ?? 0,
      channels: channels.map((item) => ({
        channelId: item.channelId,
        providerName: item.channel?.providerName,
        providerId: item.channel?.providerId,
      })),
      groups: groups.map((item) => ({
        groupId: item.groupId,
        groupName: item.group?.name,
      })),
      initialStatusConfig: flow.initialStatusConfig ?? null,
      createdAt: flow.createdAt,
      updatedAt: flow.updatedAt,
    };
  }

  private pickAssignedUsers(
    desiredUserIds: string[] | undefined,
    availableUserIds: string[],
  ): string[] {
    const available = new Set(availableUserIds);

    if (!desiredUserIds || desiredUserIds.length === 0) {
      return Array.from(available.values());
    }

    const invalid = desiredUserIds.filter((id) => !available.has(id));
    if (invalid.length > 0) {
      throw new BadRequestException(
        `Các user sau không thuộc nhóm đã chọn: ${invalid.join(", ")}`,
      );
    }

    return Array.from(new Set(desiredUserIds));
  }

  private async getAvailableUserIds(groupIds: string[]): Promise<string[]> {
    if (!groupIds.length) {
      return [];
    }

    const members = await this.groupMemberRepository
      .createQueryBuilder("member")
      .where("member.groupId IN (:...groupIds)", { groupIds })
      .andWhere("member.isAssignable = :assignable", { assignable: true })
      .andWhere(
        "(member.assignableAfter IS NULL OR member.assignableAfter <= NOW())",
      )
      .andWhere(
        "(member.assignableUntil IS NULL OR member.assignableUntil >= NOW())",
      )
      .getMany();

    const userIds = new Set<string>();
    members.forEach((member) => {
      if (member.userId) {
        userIds.add(member.userId);
      }
    });

    return Array.from(userIds);
  }

  private async buildUserSnapshot(
    groupIds: string[],
  ): Promise<AssignmentFlowUserDto[]> {
    if (!groupIds.length) {
      return [];
    }

    const members = await this.groupMemberRepository
      .createQueryBuilder("member")
      .leftJoinAndSelect("member.user", "user")
      .where("member.groupId IN (:...groupIds)", { groupIds })
      .andWhere("member.isAssignable = :assignable", { assignable: true })
      .andWhere(
        "(member.assignableAfter IS NULL OR member.assignableAfter <= NOW())",
      )
      .andWhere(
        "(member.assignableUntil IS NULL OR member.assignableUntil >= NOW())",
      )
      .getMany();

    const userMap = new Map<string, AssignmentFlowUserDto>();

    members.forEach((member) => {
      if (!member.userId) return;
      const existing = userMap.get(member.userId);
      const roleString = member.role as string; // Convert enum to string
      if (existing) {
        existing.groups.push({
          groupId: member.groupId,
          role: roleString,
        });
        return;
      }

      userMap.set(member.userId, {
        userId: member.userId,
        fullName: member.user?.fullName,
        username: member.user?.username,
        groups: [
          {
            groupId: member.groupId,
            role: roleString,
          },
        ],
      });
    });

    return Array.from(userMap.values());
  }

  private async loadGroups(groupIds: string[]): Promise<UserGroupEntity[]> {
    if (!groupIds.length) {
      return [];
    }
    return this.groupRepository.find({
      where: { id: In(groupIds) },
    });
  }

  private async assertChannelsAvailability(
    channelIds: string[],
    excludeFlowId?: string,
  ): Promise<void> {
    if (channelIds.length === 0) return;

    const query = this.flowChannelRepository
      .createQueryBuilder("flowChannel")
      .leftJoinAndSelect("flowChannel.flow", "flow")
      .leftJoinAndSelect("flowChannel.channel", "channel")
      .where("flowChannel.channelId IN (:...channelIds)", { channelIds });

    if (excludeFlowId) {
      query.andWhere("flowChannel.flowId <> :flowId", { flowId: excludeFlowId });
    }

    const existing = await query.getMany();
    if (existing.length > 0) {
      const conflicts = existing
        .map((item) => {
          const channelName = item.channel?.providerName || item.channelId;
          const flowName = item.flow?.name || item.flowId;
          return `${channelName} (đang thuộc cấu hình "${flowName}")`;
        })
        .join(", ");
      throw new BadRequestException(
        `Các channel sau đã thuộc một cấu hình khác: ${conflicts}`,
      );
    }
  }

  private async loadFlowUserOverrides(
    flowIds: string[],
  ): Promise<Map<string, Map<string, TelesalesFlowAssignmentUserEntity>>> {
    const map = new Map<string, Map<string, TelesalesFlowAssignmentUserEntity>>();
    if (!flowIds.length) {
      return map;
    }

    const overrides = await this.flowUserRepository.find({
      where: { flowId: In(flowIds) },
    });

    overrides.forEach((override) => {
      if (!map.has(override.flowId)) {
        map.set(override.flowId, new Map());
      }
      map.get(override.flowId)!.set(override.userId, override);
    });

    return map;
  }

  private buildOverrideMap(
    overrides: TelesalesFlowAssignmentUserEntity[],
  ): Map<string, TelesalesFlowAssignmentUserEntity> {
    const map = new Map<string, TelesalesFlowAssignmentUserEntity>();
    overrides.forEach((item) => {
      map.set(item.userId, item);
    });
    return map;
  }

  private applyUserOverrides(
    flow: TelesalesFlowAssignmentEntity,
    overrides?: Map<string, TelesalesFlowAssignmentUserEntity>,
  ): void {
    if (!flow) return;

    const disabled = new Set(
      Array.from(overrides?.entries() ?? [])
        .filter(([, value]) => value && value.isEnabled === false)
        .map(([userId]) => userId),
    );

    if (flow.assignedUserIds) {
      flow.assignedUserIds = flow.assignedUserIds.filter(
        (userId) => !disabled.has(userId),
      );
    }
  }
}

