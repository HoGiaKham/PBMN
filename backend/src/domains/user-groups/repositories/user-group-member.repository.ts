import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { UserGroupMemberEntity } from "../entities/user-group-member.entity";
import { IUserGroupMemberRepository } from "./user-group-member.repository.interface";

@Injectable()
export class UserGroupMemberRepository implements IUserGroupMemberRepository {
  constructor(
    @InjectRepository(UserGroupMemberEntity)
    private readonly repository: Repository<UserGroupMemberEntity>,
  ) {}

  async findByGroupId(groupId: string): Promise<UserGroupMemberEntity[]> {
    return this.repository.find({
      where: { groupId },
      relations: ["user", "addedByUser"],
      order: { createdAt: "ASC" },
    });
  }

  async findByGroupIds(
    groupIds: string[],
  ): Promise<UserGroupMemberEntity[]> {
    if (groupIds.length === 0) {
      return [];
    }

    return this.repository
      .createQueryBuilder("member")
      .leftJoinAndSelect("member.user", "user")
      .where("member.groupId IN (:...groupIds)", { groupIds })
      .orderBy("member.groupId", "ASC")
      .getMany();
  }

  async findByUserId(userId: string): Promise<UserGroupMemberEntity[]> {
    return this.repository.find({
      where: { userId },
      relations: ["group", "group.creator"],
    });
  }

  async findByGroupIdAndUserId(
    groupId: string,
    userId: string,
  ): Promise<UserGroupMemberEntity | null> {
    return this.repository.findOne({
      where: { groupId, userId },
      relations: ["user", "group"],
    });
  }

  async create(
    data: Partial<UserGroupMemberEntity>,
  ): Promise<UserGroupMemberEntity> {
    const member = this.repository.create(data);
    return this.repository.save(member);
  }

  async update(
    id: string,
    data: Partial<UserGroupMemberEntity>,
  ): Promise<UserGroupMemberEntity> {
    await this.repository.update(id, data);
    const member = await this.repository.findOne({
      where: { id },
      relations: ["user", "group"],
    });
    if (!member) {
      throw new Error(`UserGroupMember with id ${id} not found`);
    }
    return member;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async deleteByGroupIdAndUserId(
    groupId: string,
    userId: string,
  ): Promise<void> {
    await this.repository.delete({ groupId, userId });
  }
}
