import {
  ArrayMinSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";

class InitialStatusConfigDto {
  @IsOptional()
  @IsUUID7()
  defaultStatusId?: string;

  @IsOptional()
  @IsUUID7()
  existingCustomerStatusId?: string;

  @IsOptional()
  @IsUUID7()
  newCustomerStatusId?: string;
}

export class CreateTelesaleFlowAssignmentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsUUID7()
  accountId?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsString({ each: true })
  channelIds: string[];

  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsString({ each: true })
  groupIds: string[];

  @IsArray()
  @IsString({ each: true })
  @ArrayUnique()
  @IsOptional()
  assignedUserIds?: string[];

  @IsOptional()
  @ValidateNested()
  @Type(() => InitialStatusConfigDto)
  initialStatusConfig?: InitialStatusConfigDto;
}

