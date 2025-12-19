import { Injectable, NotFoundException, Inject } from "@nestjs/common";
import { IUserGroupRepository } from "../../domain/repositories/user-group.repository.interface";
import { IUserGroupPermissionRepository } from "../../domain/repositories/user-group-permission.repository.interface";
import {
  UserGroupRepositoryToken,
  UserGroupPermissionRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { UserGroupPermissionEntity } from "../../domain/entities/user-group-permission.entity";

@Injectable()
export class GetGroupPermissionsUseCase {
  constructor(
    @Inject(UserGroupRepositoryToken)
    private readonly groupRepository: IUserGroupRepository,
    @Inject(UserGroupPermissionRepositoryToken)
    private readonly permissionRepository: IUserGroupPermissionRepository,
  ) {}

  async execute(groupId: string): Promise<UserGroupPermissionEntity[]> {
    const group = await this.groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${groupId} not found`);
    }

    return this.permissionRepository.findByGroupId(groupId);
  }
}

