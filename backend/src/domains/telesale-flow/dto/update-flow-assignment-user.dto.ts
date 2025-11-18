import { IsBoolean } from "class-validator";

export class UpdateFlowAssignmentUserDto {
  @IsBoolean()
  enabled: boolean;
}


