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

class ScheduledActionConditionDto {
  @IsOptional()
  @IsBoolean()
  requireStatusUnchanged?: boolean;
}

class ScheduledActionDto {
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
  @Type(() => ScheduledActionConditionDto)
  conditions?: ScheduledActionConditionDto;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  description?: string;
}

class ActivityBehaviorDto {
  @IsOptional()
  @IsEnum(ActivityBehaviorType)
  type?: ActivityBehaviorType;

  @IsOptional()
  @IsString()
  description?: string;
}

class ActivityMetadataDto {
  @IsOptional()
  @IsArray()
  @IsEnum(UserGroupType, { each: true })
  allowedGroupTypes?: UserGroupType[];

  @IsOptional()
  @ValidateNested()
  @Type(() => ActivityBehaviorDto)
  behavior?: ActivityBehaviorDto;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ScheduledActionDto)
  scheduledActions?: ScheduledActionDto[];
}

export class UpdateTelesalesTaskActivityDto {
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsUUID7()
  fromStatusId?: string | null; // Trạng thái hiện tại

  @IsOptional()
  @IsUUID7()
  toStatusId?: string; // Trạng thái có thể chuyển đến

  @IsOptional()
  @IsUUID7()
  actionId?: string; // Hành động cho phép

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean; // Có kích hoạt hay không

  @IsOptional()
  @ValidateNested()
  @Type(() => ActivityMetadataDto)
  metadata?: ActivityMetadataDto; // Metadata bổ sung cho action
}
