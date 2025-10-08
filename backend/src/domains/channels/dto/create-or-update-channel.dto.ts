import {
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from "class-validator";
import {
  ChannelProvider,
  ChannelProviderEnum,
} from "../types/channel-provider.type";

export class CreateOrUpdateChannelDto {
  @IsNotEmpty()
  @IsNumber()
  userId: number;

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
  accountId: number;

  @IsNotEmpty()
  @IsDate()
  expiresAt: Date;
}
