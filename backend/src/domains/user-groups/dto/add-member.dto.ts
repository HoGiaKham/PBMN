import { IsUUID, IsEnum, IsOptional } from "class-validator";
import { UserGroupRole } from "src/shared/enums/user-group.enums";

export class AddMemberDto {
  @IsUUID()
  userId: string; // User ID cần thêm vào group

  @IsOptional()
  @IsEnum(UserGroupRole)
  role?: UserGroupRole; // Vai trò trong nhóm (mặc định là MEMBER)
}

