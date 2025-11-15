import { IsObject } from "class-validator";

export class UpdatePermissionDto {
  @IsObject()
  permissions: Record<string, boolean>; // Object chứa các quyền
}

