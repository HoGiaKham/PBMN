import { UserGroupLogEntity } from "../entities/user-group-log.entity";

export interface IUserGroupLogRepository {
  findByGroupId(groupId: string): Promise<UserGroupLogEntity[]>;

  create(data: Partial<UserGroupLogEntity>): Promise<UserGroupLogEntity>;
}

