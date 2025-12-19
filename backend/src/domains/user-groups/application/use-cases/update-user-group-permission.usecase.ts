import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
} from "@nestjs/common";
import { IUserGroupRepository } from "../../domain/repositories/user-group.repository.interface";
import { IUserGroupMemberRepository } from "../../domain/repositories/user-group-member.repository.interface";
import { IUserGroupPermissionRepository } from "../../domain/repositories/user-group-permission.repository.interface";
import { IUserGroupLogRepository } from "../../domain/repositories/user-group-log.repository.interface";
import {
  UserGroupRepositoryToken,
  UserGroupMemberRepositoryToken,
  UserGroupPermissionRepositoryToken,
  UserGroupLogRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { UpdatePermissionDto } from "../dto/update-permission.dto";
import { UserGroupPermissionEntity } from "../../domain/entities/user-group-permission.entity";
import { UserGroupLogAction } from "src/shared/enums/user-group.enums";

@Injectable()
export class UpdateUserGroupPermissionUseCase {
  constructor(
    @Inject(UserGroupRepositoryToken)
    private readonly groupRepository: IUserGroupRepository,
    @Inject(UserGroupMemberRepositoryToken)
    private readonly memberRepository: IUserGroupMemberRepository,
    @Inject(UserGroupPermissionRepositoryToken)
    private readonly permissionRepository: IUserGroupPermissionRepository,
    @Inject(UserGroupLogRepositoryToken)
    private readonly logRepository: IUserGroupLogRepository,
  ) {}

  async execute(
    groupId: string,
    userId: string,
    dto: UpdatePermissionDto,
    grantedBy: string,
  ): Promise<UserGroupPermissionEntity> {
    const group = await this.groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${groupId} not found`);
    }

    // Kiểm tra user có trong group không
    const member = await this.memberRepository.findByGroupIdAndUserId(
      groupId,
      userId,
    );
    if (!member) {
      throw new BadRequestException("User không có trong group");
    }

    // Tìm hoặc tạo permission
    let permission = await this.permissionRepository.findByGroupIdAndUserId(
      groupId,
      userId,
    );

    if (permission) {
      permission = await this.permissionRepository.update(permission.id, {
        permissions: dto.permissions,
        grantedBy,
      });
    } else {
      permission = await this.permissionRepository.create({
        groupId,
        userId,
        permissions: dto.permissions,
        grantedBy,
      });
    }

    // Ghi log thay đổi permission
    await this.logRepository.create({
      groupId,
      action: UserGroupLogAction.PERMISSION_CHANGED,
      userId: grantedBy,
      description: `Thay đổi quyền của user trong group`,
      metadata: { userId, permissions: dto.permissions },
    });

    return permission;
  }
}

