import { Injectable, NotFoundException, Inject } from "@nestjs/common";
import { IUserGroupRepository } from "../../domain/repositories/user-group.repository.interface";
import { IUserGroupMemberRepository } from "../../domain/repositories/user-group-member.repository.interface";
import {
  UserGroupRepositoryToken,
  UserGroupMemberRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { UserGroupMemberEntity } from "../../domain/entities/user-group-member.entity";

@Injectable()
export class GetGroupMembersUseCase {
  constructor(
    @Inject(UserGroupRepositoryToken)
    private readonly groupRepository: IUserGroupRepository,
    @Inject(UserGroupMemberRepositoryToken)
    private readonly memberRepository: IUserGroupMemberRepository,
  ) {}

  async execute(groupId: string): Promise<UserGroupMemberEntity[]> {
    const group = await this.groupRepository.findById(groupId);
    if (!group) {
      throw new NotFoundException(`UserGroup with id ${groupId} not found`);
    }

    return this.memberRepository.findByGroupId(groupId);
  }
}

