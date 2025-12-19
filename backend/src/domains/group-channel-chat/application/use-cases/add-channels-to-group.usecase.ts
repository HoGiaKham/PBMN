import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { GroupChannelChat } from "../../domain/entities/group-channel-chat.entity";
import { AddChannelsDto } from "../dto/add-channels.dto";
import { GetGroupDetailUseCase } from "./get-group-detail.usecase";

/**
 * Use case: Thêm nhiều channel vào group (có kiểm tra user và tránh trùng)
 */
@Injectable()
export class AddChannelsToGroupUseCase {
  constructor(
    @InjectRepository(GroupChannelChat)
    private readonly groupRepo: Repository<GroupChannelChat>,
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
    private readonly getGroupDetailUseCase: GetGroupDetailUseCase,
  ) {}

  async execute(
    userId: string,
    groupId: string,
    dto: AddChannelsDto,
  ): Promise<GroupChannelChat> {
    const group = await this.getGroupDetailUseCase.execute(userId, groupId);

    // Tìm toàn bộ channel theo ID
    const channels = await this.channelRepo.findBy({ id: In(dto.channelIds) });

    if (channels.length === 0) {
      throw new NotFoundException(
        `No channels found for ids: ${dto.channelIds.join(", ")}`,
      );
    }

    // Lọc ra các channel chưa có trong group
    const existingIds = new Set(group.channels.map((c) => c.id));
    const newChannelIds = channels
      .filter((c) => !existingIds.has(c.id))
      .map((c) => c.id);

    // Chỉ thêm nếu có channel mới
    if (newChannelIds.length > 0) {
      // Insert trực tiếp vào bảng join table để tránh cascade issues
      const values = newChannelIds.map((channelId) => ({
        group_id: groupId,
        channel_id: channelId,
      }));

      await this.groupRepo
        .createQueryBuilder()
        .insert()
        .into("group_channel_channels")
        .values(values)
        .execute();
    }

    // Reload group để có dữ liệu mới nhất
    return this.getGroupDetailUseCase.execute(userId, groupId);
  }
}
