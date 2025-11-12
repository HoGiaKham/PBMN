import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  Min,
} from "class-validator";
import { AccountAdChannelRole } from "../types/enums/account-ad-channel-role.enum";

export class UpdateAccountAdChannelRolesDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  @Min(1, { each: true })
  accountAdChannelIds: number[];

  @IsEnum(AccountAdChannelRole)
  role: AccountAdChannelRole;

  @IsBoolean()
  assign: boolean;
}
