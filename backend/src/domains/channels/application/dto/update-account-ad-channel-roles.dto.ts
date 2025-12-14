import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEnum,
  IsString,
} from "class-validator";
import { AccountAdChannelRole } from "../../types/enums/account-ad-channel-role.enum";

export class UpdateAccountAdChannelRolesDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  accountAdChannelIds: string[];

  @IsEnum(AccountAdChannelRole)
  role: AccountAdChannelRole;

  @IsBoolean()
  assign: boolean;
}
