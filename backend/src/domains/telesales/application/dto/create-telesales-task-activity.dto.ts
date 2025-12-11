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

  @IsString()
  id: string;

  @ValidateIf((o) => o.type === "time")
  @IsNumber()
  delayMs: number;

  @IsUUID7()
  targetStatusId: string;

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

  @IsString()
  id: string;

  @IsUUID7()
  targetStatusId: string;

  @ValidateIf((o) => o.type === "order_status")
  @IsArray()
  @IsString({ each: true })
  orderStatuses: string[];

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
