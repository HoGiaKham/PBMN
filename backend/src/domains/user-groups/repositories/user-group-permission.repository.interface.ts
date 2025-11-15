import { UserGroupPermissionEntity } from "../entities/user-group-permission.entity";

export interface IUserGroupPermissionRepository {
  findByGroupId(groupId: string): Promise<UserGroupPermissionEntity[]>;

  findByUserId(userId: string): Promise<UserGroupPermissionEntity[]>;

  findByGroupIdAndUserId(
    groupId: string,
    userId: string,
  ): Promise<UserGroupPermissionEntity | null>;

  create(
    data: Partial<UserGroupPermissionEntity>,
  ): Promise<UserGroupPermissionEntity>;

  update(
    id: string,
    data: Partial<UserGroupPermissionEntity>,
  ): Promise<UserGroupPermissionEntity>;

  delete(id: string): Promise<void>;
}

