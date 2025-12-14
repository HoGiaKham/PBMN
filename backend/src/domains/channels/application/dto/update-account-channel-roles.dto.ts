import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEnum,
  IsString,
} from "class-validator";
import { AccountChannelRole } from "../../types/enums/account-channel-role.enum";

export class UpdateAccountChannelRolesDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  accountChannelIds: string[];

  @IsEnum(AccountChannelRole)
  role: AccountChannelRole;

  @IsBoolean()
  assign: boolean;
}
