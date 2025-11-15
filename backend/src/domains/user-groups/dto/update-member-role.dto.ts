import { IsEnum } from "class-validator";
import { UserGroupRole } from "src/shared/enums/user-group.enums";

export class UpdateMemberRoleDto {
  @IsEnum(UserGroupRole)
  role: UserGroupRole; // Vai trò mới
}

