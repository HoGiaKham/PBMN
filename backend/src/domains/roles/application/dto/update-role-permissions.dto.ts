import { IsArray, IsEnum, IsString, ValidateNested } from "class-validator";
import { Type } from "class-transformer";

export class RolePermissionChangeDto {
  @IsString()
  roleId: string;

  @IsString()
  permissionId: string;

  @IsEnum(["add", "remove"])
  type: "add" | "remove";
}

export class UpdateRolePermissionsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RolePermissionChangeDto)
  changes: RolePermissionChangeDto[];
}
