import { IsOptional, IsString } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";

export class UpdateTaskStatusDto {
  @IsUUID7()
  activityId: string; // Activity được chọn

  @IsOptional()
  @IsString()
  description?: string; // Mô tả lý do chuyển trạng thái
}
