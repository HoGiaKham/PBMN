import { IsString, IsOptional, IsBoolean, IsUrl, IsUUID } from "class-validator";

export class CreateLadiPageDto {
  @IsString()
  @IsUrl()
  link: string; // Link của trang LadiPage

  @IsString()
  @IsUUID()
  flowId: string; // ID của flow mà link này thuộc về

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

