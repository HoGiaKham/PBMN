import { PartialType } from "@nestjs/mapped-types";
import { CreateTelesaleFlowAssignmentDto } from "./create-telesale-flow-assignment.dto";
import { IsArray, IsOptional, IsString, ArrayUnique } from "class-validator";

export class UpdateTelesaleFlowAssignmentDto extends PartialType(
  CreateTelesaleFlowAssignmentDto,
) {
  @IsArray()
  @IsString({ each: true })
  @ArrayUnique()
  @IsOptional()
  channelIds?: string[];

  @IsArray()
  @IsString({ each: true })
  @ArrayUnique()
  @IsOptional()
  groupIds?: string[];

  @IsArray()
  @IsString({ each: true })
  @ArrayUnique()
  @IsOptional()
  assignedUserIds?: string[];
}

