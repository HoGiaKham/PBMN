// src/domains/workflow-logs/dto/action-events-filter.dto.ts
import { IsEnum, IsOptional, IsString } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { ActionEventResult } from "../types/enums/workflow-log.enums";

export class ActionEventsFilterDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  accountRunId?: string;

  @IsOptional()
  @IsString()
  action?: string;

  @IsOptional()
  @IsEnum(ActionEventResult)
  result?: ActionEventResult; // SUCCESS | FAILED

  @IsOptional()
  @IsString()
  adId?: string;

  constructor() {
    super();
    this.limit = 50;
  }
}
