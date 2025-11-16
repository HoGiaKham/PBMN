import { Exclude, Expose } from "class-transformer";

/**
 * User Response DTO
 *
 * Định nghĩa chính xác fields nào được trả về trong API responses
 * @Expose() - Chỉ những fields này mới được trả về
 *
 * ⚠️ SECURITY: Password và các fields nhạy cảm KHÔNG có trong đây
 */
@Exclude() // Mặc định exclude tất cả
export class UserResponseDto {
  @Expose()
  id: string;

  @Expose()
  username: string;

  @Expose()
  fullName: string;

  @Expose()
  isActive: boolean;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;

  @Expose()
  importMetadata?: Record<string, any> | null;

  // password - KHÔNG expose
  // deletedAt - KHÔNG expose
  // roles - expose riêng nếu cần
}

/**
 * User with Roles Response DTO
 * Dùng khi cần trả về cả roles
 */
@Exclude()
export class UserWithRolesResponseDto extends UserResponseDto {
  @Expose()
  roles: any[]; // Hoặc RoleResponseDto[]
}
