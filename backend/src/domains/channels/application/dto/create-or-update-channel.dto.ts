import {
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from "class-validator";
import {
  ChannelProvider,
  ChannelProviderEnum,
} from "../../types/channel-provider.type";

export class CreateOrUpdateChannelDto {
  @IsNotEmpty()
  @IsString()
  userId: string;

  @IsNotEmpty()
  @IsString()
  providerId: string;

  @IsNotEmpty()
  @IsString()
  providerName: string;

  @IsOptional()
  @IsString()
  providerCategory?: string;

  @IsOptional()
  @IsString()
  accessToken?: string;

  @IsNotEmpty()
  @IsEnum(ChannelProviderEnum)
  provider: ChannelProvider;

  @IsNotEmpty()
  @IsString()
  accountId: string;

  @IsNotEmpty()
  @IsDate()
  expiresAt: Date;
}
