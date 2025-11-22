import { IsBoolean, IsOptional, IsString } from "class-validator";

export class UserResponsibilityDto {
  @IsString()
  userId: string;

  @IsBoolean()
  @IsOptional()
  canReceiveTasks?: boolean;

  @IsBoolean()
  @IsOptional()
  canManageTasks?: boolean;
}

