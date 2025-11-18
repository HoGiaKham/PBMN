import { IsEnum, IsOptional } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { UserGroupRole } from "src/shared/enums/user-group.enums";

export class AddMemberDto {
  @IsUUID7()
  userId: string; // User ID cần thêm vào group

  @IsOptional()
  @IsEnum(UserGroupRole)
  role?: UserGroupRole; // Vai trò trong nhóm (mặc định là MEMBER)
}
