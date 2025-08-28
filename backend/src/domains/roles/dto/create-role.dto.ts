import { IsNotEmpty, IsString, IsArray, IsInt } from "class-validator";
import { Type } from "class-transformer";

export class CreateRoleDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  permissionIds: number[];
}
