import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { GroupChannelChat } from "../../domain/entities/group-channel-chat.entity";
import { RemoveChannelsDto } from "../dto/remove-channels.dto";
import { GetGroupDetailUseCase } from "./get-group-detail.usecase";

/**
 * Use case: Xóa nhiều channel ra khỏi group (có kiểm tra user)
 */
@Injectable()
export class RemoveChannelsFromGroupUseCase {
  constructor(
    @InjectRepository(GroupChannelChat)
    private readonly groupRepo: Repository<GroupChannelChat>,
    private readonly getGroupDetailUseCase: GetGroupDetailUseCase,
  ) {}

  async execute(
    userId: string,
    groupId: string,
    dto: RemoveChannelsDto,
  ): Promise<{
    group: GroupChannelChat;
    removedIds: string[];
    notFoundIds: string[];
  }> {
    const group = await this.getGroupDetailUseCase.execute(userId, groupId);

    // Nếu group không có channel nào thì trả về sớm
    if (!group.channels || group.channels.length === 0) {
      return { group, removedIds: [], notFoundIds: dto.channelIds };
    }

    const normalizedIds = dto.channelIds.map((id) => id.toString());
    const currentIds = new Set(group.channels.map((c) => c.id));
    const removedIds = normalizedIds.filter((id) => currentIds.has(id));
    const notFoundIds = normalizedIds.filter((id) => !currentIds.has(id));

    // Xóa những channel có trong group - Delete trực tiếp từ join table
    if (removedIds.length > 0) {
      await this.groupRepo
        .createQueryBuilder()
        .delete()
        .from("group_channel_channels")
        .where("group_id = :groupId", { groupId })
        .andWhere("channel_id IN (:...channelIds)", { channelIds: removedIds })
        .execute();
    }

    // Reload group để có dữ liệu mới nhất
    const updatedGroup = await this.getGroupDetailUseCase.execute(
      userId,
      groupId,
    );
    return { group: updatedGroup, removedIds, notFoundIds };
  }
}
