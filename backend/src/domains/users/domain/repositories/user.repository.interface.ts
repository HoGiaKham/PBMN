import { User } from "../entities/user.entity";

export interface IUserRepository {
  /**
   * Lấy tất cả users active (có thể filter theo role)
   */
  findActiveUsers(filter?: { roleIds?: string[] }): Promise<User[]>;

  findById(id: string): Promise<User | null>;

  findByUsername(username: string): Promise<User | null>;

  /**
   * Kiểm tra user có permission cụ thể không
   * @param userId - ID của user
   * @param permission - Permission action cần kiểm tra
   * @returns true nếu user có permission, false nếu không
   */
  hasPermission(userId: string, permission: string): Promise<boolean>;
}
