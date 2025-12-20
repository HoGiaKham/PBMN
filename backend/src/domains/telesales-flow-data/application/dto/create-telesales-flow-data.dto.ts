import { IsBoolean, IsObject, IsOptional, IsString } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { TelesalesFlowDataType } from "../../domain/entities/telesales-flow-data.entity";
import { TelesalesFlowDataMetadata } from "../../domain/types/telesales-flow-data-metadata.type";

export class CreateTelesalesFlowDataDto {
  @IsOptional()
  @IsString()
  name?: string; // Tên nguồn dữ liệu (optional)

  @IsOptional()
  @IsObject()
  metadata?: TelesalesFlowDataMetadata; // Metadata dạng JSON (có thể chứa link cho ladi-page)

  @IsOptional()
  @IsUUID7()
  flowId?: string; // ID của flow mà data này thuộc về (optional)

  @IsOptional()
  @IsString()
  type?: TelesalesFlowDataType; // Loại nguồn dữ liệu (default: hotline)

  @IsOptional()
  @IsBoolean()
  isActive?: boolean; // Trạng thái hoạt động (default: false)
}


