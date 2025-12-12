import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TelesalesFlowAssignmentEntity } from "../../domain/entities/telesales-flow-assignment.entity";
import { TelesalesFlowAssignmentChannelEntity } from "../../domain/entities/telesales-flow-assignment-channel.entity";
import { TelesalesFlowAssignmentUserEntity } from "../../domain/entities/telesales-flow-assignment-user.entity";

@Injectable()
export class FindFlowByChannelIdUseCase {
  constructor(
    @InjectRepository(TelesalesFlowAssignmentChannelEntity)
    private readonly flowChannelRepository: Repository<TelesalesFlowAssignmentChannelEntity>,
    @InjectRepository(TelesalesFlowAssignmentUserEntity)
    private readonly flowUserRepository: Repository<TelesalesFlowAssignmentUserEntity>,
  ) {}

  async execute(
    channelId: string,
  ): Promise<TelesalesFlowAssignmentEntity | null> {
    const flowChannel = await this.flowChannelRepository
      .createQueryBuilder("fc")
      .leftJoinAndSelect("fc.flow", "flow")
      .leftJoinAndSelect("flow.channels", "channels")
      .leftJoinAndSelect("channels.channel", "channel")
      .leftJoinAndSelect("flow.groups", "groups")
      .leftJoinAndSelect("groups.group", "group")
      .where("fc.channelId = :channelId", { channelId })
      .andWhere("flow.isActive = :isActive", { isActive: true })
      .select([
        "fc.id",
        "fc.channelId",
        "flow.id",
        "flow.name",
        "flow.description",
        "flow.isActive",
        "flow.assignedUserIds",
        "flow.initialStatusConfig",
        "flow.createdAt",
        "flow.updatedAt",
        "channels.channelId",
        "channel.id",
        "channel.providerName",
        "channel.providerId",
        "groups.groupId",
        "group.id",
        "group.name",
        "group.type",
      ])
      .getOne();

    if (!flowChannel?.flow) {
      return null;
    }

    // Load assignedUserIds từ TelesalesFlowAssignmentUserEntity
    const enabledUsers = await this.flowUserRepository.find({
      where: {
        flowId: flowChannel.flow.id,
        isEnabled: true,
        canReceiveTasks: true,
      },
      select: ["userId"],
    });

    flowChannel.flow.assignedUserIds = enabledUsers.map((u) => u.userId);

    return flowChannel.flow;
  }
}
