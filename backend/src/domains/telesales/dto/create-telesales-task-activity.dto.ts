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
  @IsString()
  id: string;

  @IsNumber()
  delayMs: number;

  @IsUUID7()
  targetStatusId: string;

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
  @IsEnum(ActivityBehaviorType)
  type: ActivityBehaviorType;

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

export class CreateTelesalesTaskActivityDto {
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsUUID7()
  fromStatusId?: string | null; // Trạng thái hiện tại

  @IsUUID7()
  toStatusId: string; // Trạng thái có thể chuyển đến

  @IsUUID7()
  actionId: string; // Hành động được phép thực hiện

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean; // Có kích hoạt hay không

  @IsOptional()
  @ValidateNested()
  @Type(() => ActivityMetadataDto)
  metadata?: ActivityMetadataDto;
}
