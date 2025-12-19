import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { GroupChannelChat } from "../../domain/entities/group-channel-chat.entity";

/**
 * Use case: Lấy chi tiết 1 group theo ID + userId
 * Load channels kèm account_channel (filtered by userId + isActive)
 */
@Injectable()
export class GetGroupDetailUseCase {
  constructor(
    @InjectRepository(GroupChannelChat)
    private readonly groupRepo: Repository<GroupChannelChat>,
  ) {}

  async execute(userId: string, id: string): Promise<GroupChannelChat> {
    const group = await this.groupRepo
      .createQueryBuilder("group")
      .leftJoinAndSelect("group.channels", "channel")
      .leftJoinAndSelect(
        "channel.accountChannels",
        "accountChannel",
        "accountChannel.userId = :userId AND accountChannel.isActive = :isActive",
        { userId, isActive: true },
      )
      .where("group.id = :id", { id })
      .andWhere("group.userId = :userId", { userId })
      .getOne();

    if (!group) throw new NotFoundException(`Group ${id} not found`);
    return group;
  }
}
