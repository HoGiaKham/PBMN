import { IsBoolean, IsOptional } from "class-validator";

export class UpdateFlowAssignmentUserDto {
  @IsBoolean()
  enabled: boolean;

  @IsOptional()
  @IsBoolean()
  canReceiveTasks?: boolean;
}


