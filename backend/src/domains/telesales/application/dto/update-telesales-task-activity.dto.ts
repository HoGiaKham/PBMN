import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  ValidateIf,
  ValidateNested,
} from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { UserGroupType } from "src/shared/enums/user-group.enums";

class TimeBasedScheduledActionConditionDto {
  @IsOptional()
  @IsBoolean()
  requireStatusUnchanged?: boolean;
}

class TimeBasedScheduledActionDto {
  @IsIn(["time"])
  type: "time";

  @IsOptional()
  @IsString()
  id?: string;

  @ValidateIf((o) => o.type === "time")
  @IsOptional()
  @IsNumber()
  delayMs?: number;

  @IsOptional()
  @IsUUID7()
  targetStatusId?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => TimeBasedScheduledActionConditionDto)
  conditions?: TimeBasedScheduledActionConditionDto;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

class OrderStatusBasedScheduledActionDto {
  @IsIn(["order_status"])
  type: "order_status";

  @IsOptional()
  @IsString()
  id?: string;

  @IsOptional()
  @IsUUID7()
  targetStatusId?: string;

  @ValidateIf((o) => o.type === "order_status")
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  orderStatuses?: string[];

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
  scheduledActions?: Array<
    TimeBasedScheduledActionDto | OrderStatusBasedScheduledActionDto
  >;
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
