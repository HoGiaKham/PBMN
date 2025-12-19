import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { GroupChannelChat } from "../../domain/entities/group-channel-chat.entity";
import { UpdateGroupDto } from "../dto/update-group.dto";
import { GetGroupDetailUseCase } from "./get-group-detail.usecase";

/**
 * Use case: Cập nhật thông tin group (hiện tại chỉ hỗ trợ đổi tên)
 */
@Injectable()
export class UpdateGroupUseCase {
  constructor(
    @InjectRepository(GroupChannelChat)
    private readonly groupRepo: Repository<GroupChannelChat>,
    private readonly getGroupDetailUseCase: GetGroupDetailUseCase,
  ) {}

  async execute(
    userId: string,
    groupId: string,
    dto: UpdateGroupDto,
  ): Promise<GroupChannelChat> {
    const group = await this.getGroupDetailUseCase.execute(userId, groupId);

    group.name = dto.name;
    return await this.groupRepo.save(group);
  }
}
