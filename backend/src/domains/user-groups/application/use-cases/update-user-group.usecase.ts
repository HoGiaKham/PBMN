import { Injectable, NotFoundException, Inject } from "@nestjs/common";
import { IUserGroupRepository } from "../../domain/repositories/user-group.repository.interface";
import { IUserGroupLogRepository } from "../../domain/repositories/user-group-log.repository.interface";
import {
  UserGroupRepositoryToken,
  UserGroupLogRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { UpdateUserGroupDto } from "../dto/update-user-group.dto";
import { UserGroupEntity } from "../../domain/entities/user-group.entity";
import { UserGroupLogAction } from "src/shared/enums/user-group.enums";

@Injectable()
export class UpdateUserGroupUseCase {
  constructor(
    @Inject(UserGroupRepositoryToken)
    private readonly groupRepository: IUserGroupRepository,
    @Inject(UserGroupLogRepositoryToken)
    private readonly logRepository: IUserGroupLogRepository,
  ) {}

  async execute(
    id: string,
    dto: UpdateUserGroupDto,
    userId: string,
  ): Promise<UserGroupEntity> {
    const group = await this.groupRepository.findById(id);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${id} not found`);
    }

    const updatedGroup = await this.groupRepository.update(id, dto);

    // Ghi log cập nhật
    await this.logRepository.create({
      groupId: id,
      action: UserGroupLogAction.UPDATED,
      userId,
      description: "Group được cập nhật",
      metadata: { changes: dto },
    });

    return updatedGroup;
  }
}

