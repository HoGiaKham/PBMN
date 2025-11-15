import { IsUUID, IsOptional, IsString } from "class-validator";

export class UpdateTaskStatusDto {
  @IsUUID()
  toStatusId: string; // Trạng thái mới (status ID)

  @IsOptional()
  @IsString()
  description?: string; // Mô tả lý do chuyển trạng thái
}

