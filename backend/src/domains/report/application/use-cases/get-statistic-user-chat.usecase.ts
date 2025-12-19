import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { MessageEntity } from "src/domains/message/domain/entities/message.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { UserGroupMemberEntity } from "src/domains/user-groups/domain/entities/user-group-member.entity";
import { UserGroupEntity } from "src/domains/user-groups/domain/entities/user-group.entity";
import { formatDateToYMD } from "src/common/helper/date-time.helper";
import {
  UserChatStatisticRequestDto,
  UserChatStatisticResponseDto,
} from "../dto/user-chat-statistic.dto";
import { AccountChannel } from "src/domains/channels/domain/entities/account-channel.entity";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { UserGroupRole } from "src/shared/enums/user-group.enums";

@Injectable()
export class GetStatisticUserChatUseCase {
  constructor(
    @InjectRepository(MessageEntity)
    private readonly messageRepo: Repository<MessageEntity>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(UserGroupMemberEntity)
    private readonly userGroupMemberRepo: Repository<UserGroupMemberEntity>,
    @InjectRepository(UserGroupEntity)
    private readonly userGroupRepo: Repository<UserGroupEntity>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
  ) {}

  async execute(
    currentUserId: string,
    payload: UserChatStatisticRequestDto,
  ): Promise<UserChatStatisticResponseDto> {
    const start = new Date(payload.fromDate);
    const end = new Date(payload.toDate);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new BadRequestException("fromDate/toDate không hợp lệ");
    }

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    if (start > end) {
      throw new BadRequestException("fromDate phải nhỏ hơn hoặc bằng toDate");
    }

    // Lấy tất cả các group mà current user tham gia
    const userGroups = await this.userGroupMemberRepo.find({
      where: { userId: currentUserId },
      select: ["groupId"],
    });

    if (userGroups.length === 0) {
      return {
        range: {
          fromDate: formatDateToYMD(start),
          toDate: formatDateToYMD(end),
        },
        groups: [],
      };
    }

    const allowedGroupIds = userGroups.map((ug) => ug.groupId);

    // Filter theo groupId nếu có
    const targetGroupIds = payload.groupId
      ? [payload.groupId].filter((id) => allowedGroupIds.includes(id))
      : allowedGroupIds;

    if (targetGroupIds.length === 0) {
      return {
        range: {
          fromDate: formatDateToYMD(start),
          toDate: formatDateToYMD(end),
        },
        groups: [],
      };
    }

    // Lấy thông tin các group
    const groups = await this.userGroupRepo.find({
      where: { id: In(targetGroupIds) },
      select: ["id", "name"],
    });

    const groupMap = new Map(groups.map((g) => [g.id, g.name]));

    // Lấy tất cả user trong các group, CHỈ lấy member và leader (không lấy manager)
    const allGroupMembers = await this.userGroupMemberRepo.find({
      where: {
        groupId: In(targetGroupIds),
        role: In([UserGroupRole.MEMBER, UserGroupRole.LEAD]),
      },
      select: ["groupId", "userId", "role"],
    });

    if (allGroupMembers.length === 0) {
      return {
        range: {
          fromDate: formatDateToYMD(start),
          toDate: formatDateToYMD(end),
        },
        groups: targetGroupIds.map((groupId) => ({
          groupId,
          groupName: groupMap.get(groupId) || `Group ${groupId}`,
          totalMessages: 0,
          users: [],
          channels: [],
        })),
      };
    }

    // Lấy tất cả userIds duy nhất
    const allUserIds = Array.from(
      new Set(allGroupMembers.map((m) => m.userId)),
    );

    // Lấy các channel mà các user này join vào (unique)
    const accountChannels = await this.accountChannelRepo.find({
      where: { userId: In(allUserIds) },
      select: ["channelId", "userId"],
    });

    const userChannelMap = new Map<string, Set<string>>();
    accountChannels.forEach((ac) => {
      if (!userChannelMap.has(ac.userId)) {
        userChannelMap.set(ac.userId, new Set());
      }
      userChannelMap.get(ac.userId)!.add(ac.channelId);
    });

    // Lấy unique channel IDs
    const allChannelIds = Array.from(
      new Set(accountChannels.map((ac) => ac.channelId)),
    );

    // Filter theo channelId nếu có
    const targetChannelIds = payload.channelId
      ? [payload.channelId].filter((id) => allChannelIds.includes(id))
      : allChannelIds;

    // Lấy thông tin channels
    const channels =
      targetChannelIds.length > 0
        ? await this.channelRepo.find({
            where: { id: In(targetChannelIds) },
            select: ["id", "providerId", "providerName"],
          })
        : [];

    const channelMap = new Map(
      channels.map((c) => [
        c.id,
        { providerId: c.providerId, providerName: c.providerName },
      ]),
    );

    // Tính message statistics cho mỗi user và channel
    const messageStats = await this.getMessageStatistics(
      allUserIds,
      targetChannelIds,
      start,
      end,
    );

    // Lấy thông tin user để có fullName
    const users =
      allUserIds.length > 0
        ? await this.userRepo.find({
            where: { id: In(allUserIds) },
            select: ["id", "fullName"],
          })
        : [];

    const userMap = new Map(
      users.map((u) => [u.id, u.fullName || `User ${u.id}`]),
    );

    // Tính toán thống kê cho từng group
    const groupStatistics = targetGroupIds.map((groupId) => {
      // Lấy tất cả user trong group này
      const groupUserIds = allGroupMembers
        .filter((m) => m.groupId === groupId)
        .map((m) => m.userId);

      if (groupUserIds.length === 0) {
        return {
          groupId,
          groupName: groupMap.get(groupId) || `Group ${groupId}`,
          totalMessages: 0,
          users: [],
          channels: [],
        };
      }

      // Lấy unique channels của group này (từ các user trong group)
      const groupChannelIds = new Set<string>();
      groupUserIds.forEach((userId) => {
        const userChannels = userChannelMap.get(userId);
        if (userChannels) {
          userChannels.forEach((channelId) => {
            if (targetChannelIds.includes(channelId)) {
              groupChannelIds.add(channelId);
            }
          });
        }
      });

      // Tính channel statistics cho group
      const groupChannelStats = Array.from(groupChannelIds)
        .map((channelId) => {
          const channelInfo = channelMap.get(channelId);
          if (!channelInfo) {
            return null;
          }

          // Tính tổng message count của channel trong group này
          let channelMessageCount = 0;
          groupUserIds.forEach((userId) => {
            const key = `${userId}:${channelId}`;
            channelMessageCount += messageStats.get(key) || 0;
          });

          return {
            channelId,
            providerId: channelInfo.providerId,
            providerName: channelInfo.providerName,
            messageCount: channelMessageCount,
          };
        })
        .filter((c): c is NonNullable<typeof c> => c !== null);

      // Tính user statistics với channel details
      const groupUsers = groupUserIds
        .map((userId) => {
          const fullName = userMap.get(userId) || `User ${userId}`;

          // Tính tổng message count của user (trong các channel được filter)
          let totalUserMessages = 0;
          const userChannelStats: Array<{
            channelId: string;
            providerId: string;
            providerName: string;
            messageCount: number;
          }> = [];

          const userChannels = userChannelMap.get(userId) || new Set();
          userChannels.forEach((channelId) => {
            if (targetChannelIds.includes(channelId)) {
              const key = `${userId}:${channelId}`;
              const count = messageStats.get(key) || 0;
              if (count > 0) {
                const channelInfo = channelMap.get(channelId);
                if (channelInfo) {
                  userChannelStats.push({
                    channelId,
                    providerId: channelInfo.providerId,
                    providerName: channelInfo.providerName,
                    messageCount: count,
                  });
                  totalUserMessages += count;
                }
              }
            }
          });

          return {
            userId,
            fullName,
            messageCount: totalUserMessages,
            channels: userChannelStats,
          };
        })
        .filter((u) => u.messageCount > 0);

      // Tính tổng số tin nhắn của group
      const totalMessages = groupUsers.reduce(
        (sum, u) => sum + u.messageCount,
        0,
      );

      // Tính phần trăm cho mỗi user trong group
      const usersWithPercentage = groupUsers
        .map((user) => {
          const percentage =
            totalMessages > 0 ? (user.messageCount / totalMessages) * 100 : 0;
          return {
            userId: user.userId,
            fullName: user.fullName,
            messageCount: user.messageCount,
            percentage: Number(percentage.toFixed(2)),
            channels: user.channels,
          };
        })
        .sort((a, b) => b.messageCount - a.messageCount);

      // Sort channels by message count descending
      groupChannelStats.sort((a, b) => b.messageCount - a.messageCount);

      return {
        groupId,
        groupName: groupMap.get(groupId) || `Group ${groupId}`,
        totalMessages,
        users: usersWithPercentage,
        channels: groupChannelStats,
      };
    });

    return {
      range: {
        fromDate: formatDateToYMD(start),
        toDate: formatDateToYMD(end),
      },
      groups: groupStatistics,
    };
  }

  private async getMessageStatistics(
    userIds: string[],
    channelIds: string[],
    start: Date,
    end: Date,
  ): Promise<Map<string, number>> {
    if (userIds.length === 0 || channelIds.length === 0) {
      return new Map();
    }

    // Query để đếm số tin nhắn theo internal_user_id và channel_id
    const qb = this.messageRepo
      .createQueryBuilder("message")
      .select("message.internalUserId", "userId")
      .addSelect("message.channelId", "channelId")
      .addSelect("COUNT(message.id)", "messageCount")
      .where("message.fromInternal = :fromInternal", { fromInternal: true })
      .andWhere("message.internalUserId IS NOT NULL")
      .andWhere("message.internalUserId IN (:...userIds)", { userIds })
      .andWhere("message.channelId IN (:...channelIds)", { channelIds })
      .andWhere("message.createdAt >= :start", { start })
      .andWhere("message.createdAt <= :end", { end })
      .groupBy("message.internalUserId")
      .addGroupBy("message.channelId");

    const results = await qb.getRawMany<{
      userId: string;
      channelId: string;
      messageCount: string;
    }>();

    const statsMap = new Map<string, number>();
    results.forEach((row) => {
      const key = `${row.userId}:${row.channelId}`;
      statsMap.set(key, parseInt(row.messageCount || "0", 10));
    });

    return statsMap;
  }
}
