import { IsArray, IsEnum, IsInt, ValidateNested } from "class-validator";
import { Type } from "class-transformer";

export class RolePermissionChangeDto {
  @IsInt()
  roleId: number;

  @IsInt()
  permissionId: number;

  @IsEnum(["add", "remove"])
  type: "add" | "remove";
}

export class UpdateRolePermissionsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RolePermissionChangeDto)
  changes: RolePermissionChangeDto[];
}
