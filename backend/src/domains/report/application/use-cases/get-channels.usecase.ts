import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { UserGroupMemberEntity } from "src/domains/user-groups/domain/entities/user-group-member.entity";
import { AccountChannel } from "src/domains/channels/domain/entities/account-channel.entity";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { GetChannelsResponseDto } from "../dto/user-chat-statistic.dto";
import { UserGroupRole } from "src/shared/enums/user-group.enums";

@Injectable()
export class GetChannelsUseCase {
  constructor(
    @InjectRepository(UserGroupMemberEntity)
    private readonly userGroupMemberRepo: Repository<UserGroupMemberEntity>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
  ) {}

  async execute(
    currentUserId: string,
    groupId?: string,
  ): Promise<GetChannelsResponseDto> {
    // Lấy tất cả các group mà current user tham gia
    const userGroups = await this.userGroupMemberRepo.find({
      where: { userId: currentUserId },
      select: ["groupId"],
    });

    if (userGroups.length === 0) {
      return { channels: [] };
    }

    const allowedGroupIds = userGroups.map((ug) => ug.groupId);

    // Filter theo groupId nếu có
    const targetGroupIds = groupId
      ? [groupId].filter((id) => allowedGroupIds.includes(id))
      : allowedGroupIds;

    if (targetGroupIds.length === 0) {
      throw new BadRequestException("Group không hợp lệ");
    }

    // Lấy tất cả user trong các group, CHỈ lấy member và leader (không lấy manager)
    const allGroupMembers = await this.userGroupMemberRepo.find({
      where: {
        groupId: In(targetGroupIds),
        role: In([UserGroupRole.MEMBER, UserGroupRole.LEAD]),
      },
      select: ["userId"],
    });

    if (allGroupMembers.length === 0) {
      return { channels: [] };
    }

    // Lấy tất cả userIds duy nhất
    const allUserIds = Array.from(
      new Set(allGroupMembers.map((m) => m.userId)),
    );

    // Lấy các channel mà các user này join vào (unique)
    const accountChannels = await this.accountChannelRepo.find({
      where: { userId: In(allUserIds) },
      select: ["channelId"],
    });

    // Lấy unique channel IDs
    const channelIds = Array.from(
      new Set(accountChannels.map((ac) => ac.channelId)),
    );

    if (channelIds.length === 0) {
      return { channels: [] };
    }

    // Lấy thông tin channels
    const channels = await this.channelRepo.find({
      where: { id: In(channelIds) },
      select: ["id", "providerId", "providerName"],
      order: { providerName: "ASC" },
    });

    return {
      channels: channels.map((c) => ({
        channelId: c.id,
        providerId: c.providerId,
        providerName: c.providerName,
      })),
    };
  }
}

