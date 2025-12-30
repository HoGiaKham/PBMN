import { Injectable, NotFoundException, Inject } from "@nestjs/common";
import { IUserGroupRepository } from "../../domain/repositories/user-group.repository.interface";
import { IUserGroupMemberRepository } from "../../domain/repositories/user-group-member.repository.interface";
import { IUserGroupLogRepository } from "../../domain/repositories/user-group-log.repository.interface";
import {
  UserGroupRepositoryToken,
  UserGroupMemberRepositoryToken,
  UserGroupLogRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { UserGroupLogAction } from "src/shared/enums/user-group.enums";
import { CacheService } from "src/infrastructure/cache/cache.service";

@Injectable()
export class RemoveMemberFromGroupUseCase {
  constructor(
    @Inject(UserGroupRepositoryToken)
    private readonly groupRepository: IUserGroupRepository,
    @Inject(UserGroupMemberRepositoryToken)
    private readonly memberRepository: IUserGroupMemberRepository,
    @Inject(UserGroupLogRepositoryToken)
    private readonly logRepository: IUserGroupLogRepository,
    private readonly cacheService: CacheService,
  ) {}

  async execute(
    groupId: string,
    memberUserId: string,
    userId: string,
  ): Promise<void> {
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

    await this.memberRepository.delete(member.id);

    // Ghi log xóa member
    await this.logRepository.create({
      groupId,
      action: UserGroupLogAction.MEMBER_REMOVED,
      userId,
      description: `Xóa user khỏi group`,
      metadata: { memberId: member.id, userId: member.userId },
    });

    // Xóa cache của user bị xóa khỏi group
    await this.cacheService.deleteKeysByTag(`user_${memberUserId}`);
  }
}
