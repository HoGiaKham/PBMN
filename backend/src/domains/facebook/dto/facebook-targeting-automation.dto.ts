import { IsIn, IsInt } from "class-validator";

export class TargetingAutomationDto {
  @IsInt()
  @IsIn([0, 1])
  advantage_audience!: 0 | 1;
}
