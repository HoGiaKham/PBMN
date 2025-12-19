import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { GroupChannelChat } from "../../domain/entities/group-channel-chat.entity";
import { CreateGroupDto } from "../dto/create-group.dto";

/**
 * Use case: Tạo group mới (có thể kèm theo danh sách channel ban đầu)
 */
@Injectable()
export class CreateGroupUseCase {
  constructor(
    @InjectRepository(GroupChannelChat)
    private readonly groupRepo: Repository<GroupChannelChat>,
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
  ) {}

  async execute(
    userId: string,
    dto: CreateGroupDto,
  ): Promise<GroupChannelChat> {
    let channels: Channel[] = [];

    // Nếu có channelIds → lấy danh sách channel tương ứng
    if (dto.channelIds?.length) {
      channels = await this.channelRepo.find({
        where: { id: In(dto.channelIds) },
      });
    }

    // Tạo entity mới
    const group = this.groupRepo.create({ userId, name: dto.name, channels });

    // Lưu group vào DB
    return await this.groupRepo.save(group);
  }
}
