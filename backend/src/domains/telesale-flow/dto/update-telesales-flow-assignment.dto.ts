import { PartialType } from "@nestjs/mapped-types";
import { CreateTelesalesFlowAssignmentDto } from "./create-telesales-flow-assignment.dto";
import { IsArray, IsOptional, IsString, ArrayUnique } from "class-validator";

export class UpdateTelesalesFlowAssignmentDto extends PartialType(
  CreateTelesalesFlowAssignmentDto,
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
  productIds?: string[];

  @IsArray()
  @IsString({ each: true })
  @ArrayUnique()
  @IsOptional()
  assignedUserIds?: string[];
}

