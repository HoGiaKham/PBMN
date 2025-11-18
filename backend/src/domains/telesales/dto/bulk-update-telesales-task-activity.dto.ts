import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  ValidateIf,
  ValidateNested,
} from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { UserGroupType } from "src/shared/enums/user-group.enums";

enum ActivityBehaviorType {
  COMPLETE = "complete",
  SCHEDULER = "scheduler",
}

class BulkScheduledActionConditionDto {
  @IsOptional()
  @IsBoolean()
  requireStatusUnchanged?: boolean;
}

class BulkScheduledActionDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsOptional()
  @IsNumber()
  delayMs?: number;

  @IsOptional()
  @IsUUID7()
  targetStatusId?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => BulkScheduledActionConditionDto)
  conditions?: BulkScheduledActionConditionDto;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  description?: string;
}

class BulkActivityBehaviorDto {
  @IsOptional()
  @IsEnum(ActivityBehaviorType)
  type?: ActivityBehaviorType;

  @IsOptional()
  @IsString()
  description?: string;
}

class BulkActivityMetadataDto {
  @IsOptional()
  @IsArray()
  @IsEnum(UserGroupType, { each: true })
  allowedGroupTypes?: UserGroupType[];

  @IsOptional()
  @ValidateNested()
  @Type(() => BulkActivityBehaviorDto)
  behavior?: BulkActivityBehaviorDto;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BulkScheduledActionDto)
  scheduledActions?: BulkScheduledActionDto[];
}

class BulkUpdateActivityItemDto {
  @IsUUID7()
  id: string;

  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsUUID7()
  fromStatusId?: string | null;

  @IsOptional()
  @IsUUID7()
  toStatusId?: string;

  @IsOptional()
  @IsUUID7()
  actionId?: string;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => BulkActivityMetadataDto)
  metadata?: BulkActivityMetadataDto;
}

export class BulkUpdateTelesalesTaskActivityDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BulkUpdateActivityItemDto)
  activities: BulkUpdateActivityItemDto[];
}
