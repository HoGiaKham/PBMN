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

  /**
   * Lấy danh sách userIds dựa trên role của user trong groups
   * - Nếu user là leader (LEAD hoặc MANAGER) của ít nhất 1 group → trả về tất cả userIds từ các group đó
   * - Nếu user chỉ là member → chỉ trả về userId của chính user đó
   * @param userId - ID của user cần kiểm tra
   * @returns Danh sách userIds (unique)
   */
  getMemberUserIdsForUser(userId: string): Promise<string[]>;

  /**
   * Lấy danh sách userIds của tất cả members trong một group
   * @param groupId - ID của group
   * @returns Danh sách userIds của tất cả members trong group
   */
  getMemberUserIdsByGroupId(groupId: string): Promise<string[]>;
}
