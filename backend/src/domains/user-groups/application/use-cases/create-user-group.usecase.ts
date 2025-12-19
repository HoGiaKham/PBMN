import { Injectable, Inject } from "@nestjs/common";
import { IUserGroupRepository } from "../../domain/repositories/user-group.repository.interface";
import { IUserGroupLogRepository } from "../../domain/repositories/user-group-log.repository.interface";
import {
  UserGroupRepositoryToken,
  UserGroupLogRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { CreateUserGroupDto } from "../dto/create-user-group.dto";
import { UserGroupEntity } from "../../domain/entities/user-group.entity";
import { UserGroupLogAction } from "src/shared/enums/user-group.enums";

@Injectable()
export class CreateUserGroupUseCase {
  constructor(
    @Inject(UserGroupRepositoryToken)
    private readonly groupRepository: IUserGroupRepository,
    @Inject(UserGroupLogRepositoryToken)
    private readonly logRepository: IUserGroupLogRepository,
  ) {}

  async execute(
    dto: CreateUserGroupDto,
    userId: string,
  ): Promise<UserGroupEntity> {
    const group = await this.groupRepository.create({
      ...dto,
      createdBy: userId,
      isActive: dto.isActive ?? true,
    });

    // Ghi log tạo group
    await this.logRepository.create({
      groupId: group.id,
      action: UserGroupLogAction.CREATED,
      userId,
      description: `Group "${group.name}" được tạo`,
    });

    return group;
  }
}

