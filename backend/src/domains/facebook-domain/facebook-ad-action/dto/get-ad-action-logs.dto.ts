import { IsEnum, IsOptional, IsString } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { AdActionStatus } from "../types/enums/ad-action-log.enum";

export class GetAdActionLogsDto extends PaginatedQuery {
  @IsOptional()
  @IsEnum(AdActionStatus)
  status?: AdActionStatus;

  @IsOptional()
  @IsString()
  sourceAdId?: string;

  @IsOptional()
  @IsString()
  patternName?: string;
}
