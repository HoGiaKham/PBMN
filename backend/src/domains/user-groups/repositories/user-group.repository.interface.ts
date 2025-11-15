import { UserGroupEntity } from "../entities/user-group.entity";

export interface IUserGroupRepository {
  findAll(params: {
    type?: string;
    isActive?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: UserGroupEntity[];
    total: number;
    page: number;
    limit: number;
  }>;

  findById(id: string): Promise<UserGroupEntity | null>;

  create(data: Partial<UserGroupEntity>): Promise<UserGroupEntity>;

  update(id: string, data: Partial<UserGroupEntity>): Promise<UserGroupEntity>;

  delete(id: string): Promise<void>;
}

