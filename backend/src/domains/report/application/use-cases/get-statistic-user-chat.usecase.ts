import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { MessageEntity } from "src/domains/message/domain/entities/message.entity";
import { User } from "src/domains/users/entities/user.entity";
import { UserGroupMemberEntity } from "src/domains/user-groups/entities/user-group-member.entity";
import { UserGroupEntity } from "src/domains/user-groups/entities/user-group.entity";
import { formatDateToYMD } from "src/common/helper/date-time.helper";
import {
  UserChatStatisticRequestDto,
  UserChatStatisticResponseDto,
} from "../dto/user-chat-statistic.dto";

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
      // Nếu user không tham gia group nào, trả về empty groups
      return {
        range: {
          fromDate: formatDateToYMD(start),
          toDate: formatDateToYMD(end),
        },
        groups: [],
      };
    }

    const groupIds = userGroups.map((ug) => ug.groupId);

    // Lấy thông tin các group
    const groups = await this.userGroupRepo.find({
      where: { id: In(groupIds) },
      select: ["id", "name"],
    });

    const groupMap = new Map(groups.map((g) => [g.id, g.name]));

    // Lấy tất cả user trong các group mà current user tham gia
    const allGroupMembers = await this.userGroupMemberRepo.find({
      where: { groupId: In(groupIds) },
      select: ["groupId", "userId"],
    });

    // Tạo map: userId -> [groupId1, groupId2, ...]
    const userToGroupsMap = new Map<string, string[]>();
    allGroupMembers.forEach((member) => {
      const userId = member.userId;
      const groupId = member.groupId;
      if (!userToGroupsMap.has(userId)) {
        userToGroupsMap.set(userId, []);
      }
      userToGroupsMap.get(userId)!.push(groupId);
    });

    // Lấy tất cả userIds duy nhất
    const allUserIds = Array.from(userToGroupsMap.keys());

    if (allUserIds.length === 0) {
      return {
        range: {
          fromDate: formatDateToYMD(start),
          toDate: formatDateToYMD(end),
        },
        groups: groupIds.map((groupId) => ({
          groupId,
          groupName: groupMap.get(groupId) || `Group ${groupId}`,
          totalMessages: 0,
          users: [],
        })),
      };
    }

    // Tính thống kê tổng cho tất cả users (một lần duy nhất)
    const allStatistics = await this.getStatisticsForUsers(
      allUserIds,
      start,
      end,
    );

    // Tạo map: userId -> { messageCount, fullName }
    const userStatsMap = new Map(
      allStatistics.users.map((u) => [
        u.userId,
        { messageCount: u.messageCount, fullName: u.fullName },
      ]),
    );

    // Tính toán thống kê cho từng group
    const groupStatistics = groupIds.map((groupId) => {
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
        };
      }

      // Lấy thống kê của các user trong group này
      const groupUsers = groupUserIds
        .map((userId) => {
          const stats = userStatsMap.get(userId);
          if (!stats) return null;
          return {
            userId,
            fullName: stats.fullName,
            messageCount: stats.messageCount,
          };
        })
        .filter((u): u is NonNullable<typeof u> => u !== null);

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
          };
        })
        .sort((a, b) => b.messageCount - a.messageCount);

      return {
        groupId,
        groupName: groupMap.get(groupId) || `Group ${groupId}`,
        totalMessages,
        users: usersWithPercentage,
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

  private async getStatisticsForUsers(
    allowedUserIds: string[],
    start: Date,
    end: Date,
  ): Promise<{
    totalMessages: number;
    users: Array<{
      userId: string;
      fullName: string;
      messageCount: number;
      percentage: number;
    }>;
  }> {
    // Query để đếm số tin nhắn theo internal_user_id, chỉ lấy của các user trong danh sách allowed
    const qb = this.messageRepo
      .createQueryBuilder("message")
      .select("message.internalUserId", "userId")
      .addSelect("COUNT(message.id)", "messageCount")
      .where("message.fromInternal = :fromInternal", { fromInternal: true })
      .andWhere("message.internalUserId IS NOT NULL")
      .andWhere("message.internalUserId IN (:...allowedUserIds)", {
        allowedUserIds,
      })
      .andWhere("message.createdAt >= :start", { start })
      .andWhere("message.createdAt <= :end", { end })
      .groupBy("message.internalUserId");

    const results = await qb.getRawMany<{
      userId: string;
      messageCount: string;
    }>();

    if (results.length === 0) {
      return {
        totalMessages: 0,
        users: [],
      };
    }

    // Tính tổng số tin nhắn
    const totalMessages = results.reduce(
      (sum, row) => sum + parseInt(row.messageCount || "0", 10),
      0,
    );

    if (totalMessages === 0) {
      return {
        totalMessages: 0,
        users: [],
      };
    }

    // Lấy thông tin user để có fullName
    const userIds = results.map((r) => r.userId);
    const users =
      userIds.length > 0
        ? await this.userRepo.find({
            where: { id: In(userIds) },
            select: ["id", "fullName"],
          })
        : [];

    const userMap = new Map(
      users.map((u) => [u.id, u.fullName || `User ${u.id}`]),
    );

    // Tính phần trăm và format kết quả
    const usersData = results
      .map((row) => {
        const messageCount = parseInt(row.messageCount || "0", 10);
        const percentage =
          totalMessages > 0 ? (messageCount / totalMessages) * 100 : 0;

        return {
          userId: row.userId,
          fullName: userMap.get(row.userId) || `User ${row.userId}`,
          messageCount,
          percentage: Number(percentage.toFixed(2)),
        };
      })
      .sort((a, b) => b.messageCount - a.messageCount);

    return {
      totalMessages,
      users: usersData,
    };
  }
}
