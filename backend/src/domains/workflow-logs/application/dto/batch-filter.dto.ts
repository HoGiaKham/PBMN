// src/domains/workflow-logs/dto/batch-filter.dto.ts
import { IsOptional, IsString } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

export class BatchFilterDto extends PaginatedQuery {
  /** ID batch (Snowflake) */
  @IsOptional()
  @IsString()
  batchId?: string;

  /** yyyy-mm-dd (UTC business date) */
  @IsOptional()
  @IsString()
  businessDate?: string;

  /** yyyy-mm-dd_HH:MM */
  @IsOptional()
  @IsString()
  batchKey?: string;
}
