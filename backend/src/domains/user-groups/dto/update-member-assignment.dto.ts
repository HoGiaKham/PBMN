import {
  IsBoolean,
  IsDateString,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";

export class UpdateMemberAssignmentDto {
  @IsOptional()
  @IsBoolean()
  isAssignable?: boolean;

  @IsOptional()
  @IsDateString()
  assignableAfter?: string | null;

  @IsOptional()
  @IsDateString()
  assignableUntil?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  assignmentNote?: string | null;
}

