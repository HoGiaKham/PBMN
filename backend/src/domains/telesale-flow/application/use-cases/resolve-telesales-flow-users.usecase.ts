import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ResolveTelesalesFlowUsersDto } from "../dto/resolve-telesales-flow-users.dto";
import { AssignmentFlowUserDto } from "../dto/telesales-flow-assignment-response.dto";
import { UserGroupMemberEntity } from "../../../user-groups/domain/entities/user-group-member.entity";
import { User } from "../../../users/domain/entities/user.entity";

@Injectable()
export class ResolveTelesalesFlowUsersUseCase {
  constructor(
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
  ) {}

  async execute(
    dto: ResolveTelesalesFlowUsersDto,
  ): Promise<AssignmentFlowUserDto[]> {
    const snapshot = await this.buildUserSnapshot(dto.groupIds);
    return snapshot.map((item) => ({
      ...item,
    }));
  }

  private async buildUserSnapshot(
    groupIds: string[],
  ): Promise<AssignmentFlowUserDto[]> {
    if (!groupIds.length) {
      return [];
    }

    const members = await this.groupMemberRepository
      .createQueryBuilder("member")
      .leftJoinAndSelect("member.user", "user")
      .where("member.groupId IN (:...groupIds)", { groupIds })
      .andWhere("member.isAssignable = :assignable", { assignable: true })
      .andWhere(
        "(member.assignableAfter IS NULL OR member.assignableAfter <= NOW())",
      )
      .andWhere(
        "(member.assignableUntil IS NULL OR member.assignableUntil >= NOW())",
      )
      .getMany();

    const userMap = new Map<string, AssignmentFlowUserDto>();

    members.forEach((member) => {
      if (!member.userId) return;
      const existing = userMap.get(member.userId);
      const roleString = member.role as string;
      if (existing) {
        existing.groups.push({
          groupId: member.groupId,
          role: roleString,
        });
        return;
      }

      userMap.set(member.userId, {
        userId: member.userId,
        fullName: member.user?.fullName,
        username: member.user?.username,
        groups: [
          {
            groupId: member.groupId,
            role: roleString,
          },
        ],
      });
    });

    return Array.from(userMap.values());
  }
}
