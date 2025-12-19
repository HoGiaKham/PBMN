import { Injectable, NotFoundException, Inject } from "@nestjs/common";
import { IUserGroupRepository } from "../../domain/repositories/user-group.repository.interface";
import { IUserGroupMemberRepository } from "../../domain/repositories/user-group-member.repository.interface";
import { IUserGroupLogRepository } from "../../domain/repositories/user-group-log.repository.interface";
import {
  UserGroupRepositoryToken,
  UserGroupMemberRepositoryToken,
  UserGroupLogRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { UpdateMemberRoleDto } from "../dto/update-member-role.dto";
import { UserGroupMemberEntity } from "../../domain/entities/user-group-member.entity";
import { UserGroupLogAction } from "src/shared/enums/user-group.enums";

@Injectable()
export class UpdateMemberRoleUseCase {
  constructor(
    @Inject(UserGroupRepositoryToken)
    private readonly groupRepository: IUserGroupRepository,
    @Inject(UserGroupMemberRepositoryToken)
    private readonly memberRepository: IUserGroupMemberRepository,
    @Inject(UserGroupLogRepositoryToken)
    private readonly logRepository: IUserGroupLogRepository,
  ) {}

  async execute(
    groupId: string,
    memberUserId: string,
    dto: UpdateMemberRoleDto,
    userId: string,
  ): Promise<UserGroupMemberEntity> {
    const group = await this.groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${groupId} not found`);
    }

    const member = await this.memberRepository.findByGroupIdAndUserId(
      groupId,
      memberUserId,
    );
    if (!member) {
      throw new NotFoundException("Member không tồn tại trong group");
    }

    const oldRole = member.role;
    const updatedMember = await this.memberRepository.update(member.id, {
      role: dto.role,
    });

    // Ghi log thay đổi role
    await this.logRepository.create({
      groupId,
      action: UserGroupLogAction.PERMISSION_CHANGED,
      userId,
      description: `Thay đổi vai trò từ ${oldRole} sang ${dto.role}`,
      metadata: { memberId: member.id, oldRole, newRole: dto.role },
    });

    return updatedMember;
  }
}

