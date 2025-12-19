import { IsBoolean, IsOptional, IsString, IsUrl } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";

export class CreateLadiPageDto {
  @IsString()
  @IsUrl()
  link: string; // Link của trang LadiPage

  @IsOptional()
  @IsUUID7()
  flowId?: string; // ID của flow mà link này thuộc về (optional)

  @IsOptional()
  @IsString()
  name?: string; // Tên trang (optional)

  @IsOptional()
  @IsString()
  description?: string; // Mô tả trang (optional)

  @IsOptional()
  @IsBoolean()
  isActive?: boolean; // Trạng thái hoạt động (default: true)
}

