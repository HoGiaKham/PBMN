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
}

class ActivityMetadataDto {
  @IsOptional()
  @IsArray()
  @IsEnum(UserGroupType, { each: true })
  allowedGroupTypes?: UserGroupType[];

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isCompleteAction?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ScheduledActionDto)
  scheduledActions?: ScheduledActionDto[];
}

export class UpdateTelesalesTaskActivityDto {
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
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
  @ValidateIf((_, value) => value !== null)
  @ValidateNested()
  @Type(() => ActivityMetadataDto)
  metadata?: ActivityMetadataDto | null;
}
