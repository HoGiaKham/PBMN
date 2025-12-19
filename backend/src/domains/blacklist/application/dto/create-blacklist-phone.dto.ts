import { IsOptional, IsString, Matches } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";

export class CreateBlacklistPhoneDto {
  @IsString()
  @Matches(/^[0-9+\-\s()]+$/, {
    message:
      "Phone number must contain only digits, +, -, spaces, and parentheses",
  })
  phone: string; // Số điện thoại bị blacklist

  @IsOptional()
  @IsUUID7()
  createdBy?: string; // ID người tạo (optional, có thể lấy từ auth context)
}
