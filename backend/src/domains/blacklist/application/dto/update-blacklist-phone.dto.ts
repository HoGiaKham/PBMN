import { PartialType } from "@nestjs/mapped-types";
import { CreateBlacklistPhoneDto } from "./create-blacklist-phone.dto";
import { IsOptional, IsUUID } from "class-validator";

export class UpdateBlacklistPhoneDto extends PartialType(CreateBlacklistPhoneDto) {
  @IsOptional()
  @IsUUID()
  updatedBy?: string; // ID người cập nhật (optional, có thể lấy từ auth context)
}

