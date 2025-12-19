import { PartialType } from "@nestjs/mapped-types";
import { IsOptional } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { CreateBlacklistPhoneDto } from "./create-blacklist-phone.dto";

export class UpdateBlacklistPhoneDto extends PartialType(
  CreateBlacklistPhoneDto,
) {
  @IsOptional()
  @IsUUID7()
  updatedBy?: string; // ID người cập nhật (optional, có thể lấy từ auth context)
}
