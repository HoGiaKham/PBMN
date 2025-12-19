import { Injectable, NotFoundException, Inject } from "@nestjs/common";
import { IUserGroupRepository } from "../../domain/repositories/user-group.repository.interface";
import { UserGroupRepositoryToken } from "src/shared/tokens/di.tokens";
import { UserGroupEntity } from "../../domain/entities/user-group.entity";

@Injectable()
export class FindUserGroupByIdUseCase {
  constructor(
    @Inject(UserGroupRepositoryToken)
    private readonly groupRepository: IUserGroupRepository,
  ) {}

  async execute(id: string): Promise<UserGroupEntity> {
    const group = await this.groupRepository.findById(id);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${id} not found`);
    }
    return group;
  }
}

