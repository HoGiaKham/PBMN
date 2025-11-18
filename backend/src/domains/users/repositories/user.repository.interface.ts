import { User } from "../entities/user.entity";

export interface IUserRepository {
  /**
   * Lấy user theo round robin để assign task
   * Sử dụng database lock để đảm bảo đồng bộ giữa nhiều instance
   */
  getNextUserForRoundRobin(
    key: string,
    filter?: {
      isActive?: boolean;
      roleIds?: string[];
      userIds?: string[];
    },
  ): Promise<User | null>;

  /**
   * Lấy tất cả users active (có thể filter theo role)
   */
  findActiveUsers(filter?: { roleIds?: string[] }): Promise<User[]>;

  findById(id: string): Promise<User | null>;

  findByUsername(username: string): Promise<User | null>;
}
