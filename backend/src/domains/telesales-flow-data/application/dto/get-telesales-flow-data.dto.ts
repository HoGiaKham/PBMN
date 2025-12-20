import { Type } from "class-transformer";
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { ApproveStatus } from "src/shared/enums/telesales.enums";

export class GetTelesalesFlowDataDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Boolean)
  isActive?: boolean;

  @IsOptional()
  @IsString()
  @IsUUID7()
  flowId?: string;

  @IsOptional()
  @IsEnum(ApproveStatus)
  approveStatus?: ApproveStatus;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  override page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  override limit: number = 20;
}


