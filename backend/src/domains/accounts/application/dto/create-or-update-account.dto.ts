import { Type } from "class-transformer";
import {
  AccountProvider,
  AccountProviderEnum,
} from "../../domain/types/account-provider.type";
import {
  IsDate,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsEnum,
  IsEmail,
  IsUrl,
} from "class-validator";

export class CreateOrUpdateAccountDto {
  @IsNotEmpty()
  @IsString()
  userId: string;

  @IsNotEmpty()
  @IsEnum(AccountProviderEnum)
  provider: AccountProvider;

  @IsString()
  @IsNotEmpty()
  providerAccountId: string;

  @IsString()
  @IsNotEmpty()
  providerAccountName: string;

  @IsOptional()
  @IsEmail()
  providerAccountEmail?: string;

  @IsOptional()
  @IsUrl()
  providerAccountAvatarUrl?: string;

  @IsString()
  @IsNotEmpty()
  accessToken: string;

  @IsNotEmpty()
  @IsDate()
  @Type(() => Date)
  expiresAt: Date;
}
