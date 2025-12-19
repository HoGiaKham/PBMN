import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { UserGroupMemberEntity } from "src/domains/user-groups/domain/entities/user-group-member.entity";
import { UserGroupEntity } from "src/domains/user-groups/domain/entities/user-group.entity";
import { GetGroupsResponseDto } from "../dto/user-chat-statistic.dto";

@Injectable()
export class GetGroupsUseCase {
  constructor(
    @InjectRepository(UserGroupMemberEntity)
    private readonly userGroupMemberRepo: Repository<UserGroupMemberEntity>,
    @InjectRepository(UserGroupEntity)
    private readonly userGroupRepo: Repository<UserGroupEntity>,
  ) {}

  async execute(currentUserId: string): Promise<GetGroupsResponseDto> {
    // Lấy tất cả các group mà current user tham gia
    const userGroups = await this.userGroupMemberRepo.find({
      where: { userId: currentUserId },
      select: ["groupId"],
    });

    if (userGroups.length === 0) {
      return { groups: [] };
    }

    const groupIds = userGroups.map((ug) => ug.groupId);

    // Lấy thông tin các group
    const groups = await this.userGroupRepo.find({
      where: { id: In(groupIds) },
      select: ["id", "name"],
      order: { name: "ASC" },
    });

    return {
      groups: groups.map((g) => ({
        groupId: g.id,
        groupName: g.name,
      })),
    };
  }
}

