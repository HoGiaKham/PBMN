import { IsString, IsOptional, IsUUID, Matches } from "class-validator";

export class CreateBlacklistPhoneDto {
  @IsString()
  @Matches(/^[0-9+\-\s()]+$/, {
    message: "Phone number must contain only digits, +, -, spaces, and parentheses",
  })
  phone: string; // Số điện thoại bị blacklist

  @IsOptional()
  @IsUUID()
  createdBy?: string; // ID người tạo (optional, có thể lấy từ auth context)
}

