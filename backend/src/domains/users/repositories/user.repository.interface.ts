import { User } from "../entities/user.entity";

export interface IUserRepository {
  /**
   * Lấy tất cả users active (có thể filter theo role)
   */
  findActiveUsers(filter?: { roleIds?: string[] }): Promise<User[]>;

  findById(id: string): Promise<User | null>;

  findByUsername(username: string): Promise<User | null>;
}
