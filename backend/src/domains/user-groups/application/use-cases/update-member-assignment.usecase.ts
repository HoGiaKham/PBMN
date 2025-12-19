import { Injectable, NotFoundException, Inject } from "@nestjs/common";
import { IUserGroupRepository } from "../../domain/repositories/user-group.repository.interface";
import { IUserGroupMemberRepository } from "../../domain/repositories/user-group-member.repository.interface";
import { IUserGroupLogRepository } from "../../domain/repositories/user-group-log.repository.interface";
import {
  UserGroupRepositoryToken,
  UserGroupMemberRepositoryToken,
  UserGroupLogRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { UpdateMemberAssignmentDto } from "../dto/update-member-assignment.dto";
import { UserGroupMemberEntity } from "../../domain/entities/user-group-member.entity";
import { UserGroupLogAction } from "src/shared/enums/user-group.enums";

@Injectable()
export class UpdateMemberAssignmentUseCase {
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
    dto: UpdateMemberAssignmentDto,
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

    const updatedMember = await this.memberRepository.update(member.id, {
      isAssignable:
        dto.isAssignable !== undefined ? dto.isAssignable : member.isAssignable,
      assignableAfter:
        dto.assignableAfter !== undefined
          ? dto.assignableAfter
            ? new Date(dto.assignableAfter)
            : null
          : member.assignableAfter,
      assignableUntil:
        dto.assignableUntil !== undefined
          ? dto.assignableUntil
            ? new Date(dto.assignableUntil)
            : null
          : member.assignableUntil,
      assignmentNote:
        dto.assignmentNote !== undefined
          ? (dto.assignmentNote ?? null)
          : member.assignmentNote,
    });

    await this.logRepository.create({
      groupId,
      action: UserGroupLogAction.MEMBER_UPDATED,
      userId,
      description: "Cập nhật cấu hình nhận task của thành viên",
      metadata: {
        memberId: member.id,
        userId: member.userId,
        changes: dto,
      },
    });

    return updatedMember;
  }
}

