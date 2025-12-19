import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { GroupChannelChat } from "../../domain/entities/group-channel-chat.entity";

/**
 * Use case: Xóa channel khỏi tất cả groups của user
 * Được gọi khi disconnect page/channel để tự động cleanup
 */
@Injectable()
export class RemoveChannelsFromAllGroupsUseCase {
  constructor(
    @InjectRepository(GroupChannelChat)
    private readonly groupRepo: Repository<GroupChannelChat>,
  ) {}

  async execute(
    userId: number | string,
    channelIds: Array<string | number>,
  ): Promise<{ affected: number }> {
    if (!channelIds?.length) {
      return { affected: 0 };
    }

    const normalizedIds = channelIds.map((id) => id.toString());

    // Xóa trực tiếp từ bảng join table
    const result = await this.groupRepo
      .createQueryBuilder()
      .delete()
      .from("group_channel_channels")
      .where(
        "group_id IN (SELECT id FROM group_channel_chat WHERE userId = :userId)",
        { userId },
      )
      .andWhere("channel_id IN (:...channelIds)", { channelIds: normalizedIds })
      .execute();

    return {
      affected: result.affected || 0,
    };
  }
}
