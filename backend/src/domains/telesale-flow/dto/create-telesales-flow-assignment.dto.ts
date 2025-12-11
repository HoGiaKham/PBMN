import {
  ArrayMinSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { UserGroupType } from "src/shared/enums/user-group.enums";
import { UserResponsibilityDto } from "./user-responsibility.dto";

class FlowInitialStatusItemDto {
  @IsUUID7()
  @IsNotEmpty()
  statusId: string;

  @IsArray()
  @IsEnum(UserGroupType, { each: true })
  @ArrayUnique()
  @IsOptional()
  groupTypes?: UserGroupType[];
}

class InitialStatusConfigDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => FlowInitialStatusItemDto)
  default?: FlowInitialStatusItemDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => FlowInitialStatusItemDto)
  existingCustomer?: FlowInitialStatusItemDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => FlowInitialStatusItemDto)
  newCustomer?: FlowInitialStatusItemDto;
}

export class CreateTelesalesFlowAssignmentDto {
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

  @IsOptional()
  @IsString()
  @MaxLength(100)
  sourceCode?: string;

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
  productIds?: string[];

  @IsArray()
  @IsString({ each: true })
  @ArrayUnique()
  @IsOptional()
  assignedUserIds?: string[];

  @IsOptional()
  @ValidateNested()
  @Type(() => InitialStatusConfigDto)
  initialStatusConfig?: InitialStatusConfigDto;

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => UserResponsibilityDto)
  userResponsibilities?: UserResponsibilityDto[];
}

