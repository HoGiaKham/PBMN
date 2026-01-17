import { IsBoolean, IsOptional, IsString } from "class-validator";
import { IsNotEmpty } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";

/**
 * DTO cho cấu hình permissions của user trong flow
 * Hỗ trợ các permission như canManageOrders và có thể mở rộng thêm
 */
export class UserPermissionDto {
  @IsUUID7()
  @IsNotEmpty()
  @IsString()
  userId: string;

  @IsBoolean()
  @IsOptional()
  canManageOrders?: boolean;
}
