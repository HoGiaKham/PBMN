// src/domains/workflow-logs/dto/action-events-filter.dto.ts
import { IsEnum, IsOptional, IsString } from "class-validator";
import { ActionEventResult } from "../types/enums/workflow-log.enums";

export class ActionEventsFilterDto {
  @IsOptional()
  @IsString()
  action?: string;

  @IsOptional()
  @IsEnum(ActionEventResult)
  result?: ActionEventResult; // SUCCESS | FAILED

  @IsOptional()
  @IsString()
  adId?: string;
}
