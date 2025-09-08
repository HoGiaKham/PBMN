// src/domains/workflow-logs/dto/ad-events-filter.dto.ts
import { IsEnum, IsOptional, IsString } from "class-validator";
import { AdEventResult, AdEventType } from "../types/enums/workflow-log.enums";

export class AdEventsFilterDto {
  @IsOptional()
  @IsEnum(AdEventType)
  eventType?: AdEventType; // FETCH | VALIDATE

  @IsOptional()
  @IsEnum(AdEventResult)
  result?: AdEventResult; // OK | PASS | FAIL

  @IsOptional()
  @IsString()
  adId?: string;
}
