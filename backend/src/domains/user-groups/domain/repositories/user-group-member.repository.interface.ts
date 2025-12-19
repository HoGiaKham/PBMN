import { UserGroupMemberEntity } from "../entities/user-group-member.entity";

export interface IUserGroupMemberRepository {
  findByGroupId(groupId: string): Promise<UserGroupMemberEntity[]>;

  findByGroupIds(groupIds: string[]): Promise<UserGroupMemberEntity[]>;

  findByUserId(userId: string): Promise<UserGroupMemberEntity[]>;

  findByGroupIdAndUserId(
    groupId: string,
    userId: string,
  ): Promise<UserGroupMemberEntity | null>;

  create(data: Partial<UserGroupMemberEntity>): Promise<UserGroupMemberEntity>;

  update(
    id: string,
    data: Partial<UserGroupMemberEntity>,
  ): Promise<UserGroupMemberEntity>;

  delete(id: string): Promise<void>;

  deleteByGroupIdAndUserId(groupId: string, userId: string): Promise<void>;
}
