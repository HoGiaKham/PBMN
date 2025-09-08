// src/domains/workflow-logs/dto/batch-filter.dto.ts
import { IsOptional, IsString } from "class-validator";

export class BatchFilterDto {
  /** yyyy-mm-dd (UTC business date) */
  @IsOptional()
  @IsString()
  businessDate?: string;

  /** yyyy-mm-dd_HH:MM */
  @IsOptional()
  @IsString()
  batchKey?: string;
}
