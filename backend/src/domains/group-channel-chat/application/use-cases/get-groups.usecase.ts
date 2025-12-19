import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { GroupChannelChat } from "../../domain/entities/group-channel-chat.entity";

/**
 * Use case: Lấy danh sách tất cả group theo userId
 */
@Injectable()
export class GetGroupsUseCase {
  constructor(
    @InjectRepository(GroupChannelChat)
    private readonly groupRepo: Repository<GroupChannelChat>,
  ) {}

  async execute(userId: string): Promise<GroupChannelChat[]> {
    return this.groupRepo.find({
      where: { userId },
      relations: ["channels"],
    });
  }
}
