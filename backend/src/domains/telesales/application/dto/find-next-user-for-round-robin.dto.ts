import { IsArray, IsBoolean, IsOptional, IsString } from "class-validator";

export class FindNextUserForRoundRobinDto {
  @IsString()
  key: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  roleIds?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  userIds?: string[];
}

