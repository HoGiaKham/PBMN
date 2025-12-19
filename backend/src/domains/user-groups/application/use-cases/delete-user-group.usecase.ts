import { Injectable, NotFoundException, Inject } from "@nestjs/common";
import { IUserGroupRepository } from "../../domain/repositories/user-group.repository.interface";
import { IUserGroupLogRepository } from "../../domain/repositories/user-group-log.repository.interface";
import {
  UserGroupRepositoryToken,
  UserGroupLogRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { UserGroupLogAction } from "src/shared/enums/user-group.enums";

@Injectable()
export class DeleteUserGroupUseCase {
  constructor(
    @Inject(UserGroupRepositoryToken)
    private readonly groupRepository: IUserGroupRepository,
    @Inject(UserGroupLogRepositoryToken)
    private readonly logRepository: IUserGroupLogRepository,
  ) {}

  async execute(id: string, userId: string): Promise<void> {
    const group = await this.groupRepository.findById(id);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${id} not found`);
    }

    await this.groupRepository.delete(id);

    // Ghi log xóa group
    await this.logRepository.create({
      groupId: id,
      action: UserGroupLogAction.DELETED,
      userId,
      description: `Group "${group.name}" đã bị xóa`,
    });
  }
}

