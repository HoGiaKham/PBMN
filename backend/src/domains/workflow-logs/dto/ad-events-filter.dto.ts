// src/domains/workflow-logs/dto/ad-events-filter.dto.ts
import { IsEnum, IsOptional, IsString } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { AdEventResult, AdEventType } from "../types/enums/workflow-log.enums";

export class AdEventsFilterDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  accountRunId?: string;

  @IsOptional()
  @IsEnum(AdEventType)
  eventType?: AdEventType; // FETCH | VALIDATE

  @IsOptional()
  @IsEnum(AdEventResult)
  result?: AdEventResult; // OK | PASS | FAIL

  @IsOptional()
  @IsString()
  adId?: string;

  constructor() {
    super();
    this.limit = 50;
  }
}
