import {
  IsString,
  IsOptional,
  IsBoolean,
  Length,
  IsEmail,
} from "class-validator";
import { Type } from "class-transformer";

export class UpdateEmployeeDto {
  @IsOptional()
  @IsString()
  @Length(1, 50)
  code?: string; // Mã nhân viên

  @IsOptional()
  @IsString()
  @Length(1, 255)
  fullName?: string; // Họ và tên

  @IsOptional()
  @IsEmail()
  @Length(0, 255)
  email?: string; // Email

  @IsOptional()
  @IsString()
  @Length(0, 20)
  phone?: string; // Số điện thoại

  @IsOptional()
  @IsString()
  address?: string; // Địa chỉ

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean; // Trạng thái active
}
