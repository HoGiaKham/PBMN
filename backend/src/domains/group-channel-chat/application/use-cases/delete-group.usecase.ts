import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { GroupChannelChat } from "../../domain/entities/group-channel-chat.entity";

/**
 * Use case: Xóa toàn bộ group (có kiểm tra user)
 */
@Injectable()
export class DeleteGroupUseCase {
  constructor(
    @InjectRepository(GroupChannelChat)
    private readonly groupRepo: Repository<GroupChannelChat>,
  ) {}

  async execute(userId: string, groupId: string): Promise<HttpResult> {
    const group = await this.groupRepo.findOne({
      where: { id: groupId, userId: userId },
    });
    if (!group) throw new NotFoundException(`Group ${groupId} not found`);

    await this.groupRepo.remove(group);
    return { success: true, message: "Delete successfully" };
  }
}
